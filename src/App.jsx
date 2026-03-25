import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

// ── Theme & data ─────────────────────────────────────────────────────────────
// v2.1 - cache bust
import { T, THEMES, ThemeCtx, css, applyTheme } from "./theme.js";
import { supabase, POLES, CLIENT_TYPES, initClients, initProjets, initFactures, initCommandes3d, initStocks, services, initEquipes, chantiersMap, initAO, initArchives, initFluxInterpoles } from "./data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, niveauStock, ICONS, PAGES, STATUTS_3D, initDevis, emptyLigne, DEVIS_STATUTS, _nextDevisNum, calcLigne, calcHT, calcTVA, calcTTC, initVitrineProjects, VITRINE_CATS, initStatsVitrine, initPoseurs, MAINTENANCE_RESINE, MAINTENANCE_FDM, MACHINES, PIECES_DOSSIER, calcScore, STATUTS_AO, DOC_TYPE_ICONS, PHOTO_TYPE_COLORS } from "./utils.jsx";
import { genererDevisPDF, genererFicheChantier, genererEmailPoseur, genererRapportMensuel } from "./pdf-generators.jsx";

// ── UI Components ─────────────────────────────────────────────────────────────
import { Card, ScrollTable, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, Modal, MHead, IBox, KpiCard } from "./components/UI.jsx";
import { CreateProjetModal, ProjetModal, ClientModal, EquipeModal, ClientFormModal, AOModal, AOCreateModal, ArchiveModal, DevisModal, ProfilModal } from "./components/Modals.jsx";
import SearchOverlay from "./components/SearchOverlay.jsx";
import LandingPage from "./components/LandingPage.jsx";
import { BoutonExportCSV, BoutonRapportMensuel, BoutonExportComptable } from "./components/BoutonExport.jsx";

// ── Pages ─────────────────────────────────────────────────────────────────────
import { Dashboard, DashboardStats } from "./pages/Dashboard.jsx";
import TableauxProjets from "./pages/PageProjets.jsx";
import { FinancesTresorerie, Tresorerie } from "./pages/PageFinances.jsx";
import { CRM, PageSuiviClient } from "./pages/PageClients.jsx";
import { PageBTP, PagePose, ChantiersMap, MeteoWidget } from "./pages/PageBTP.jsx";
import { PagePoseurMobile } from "./pages/PageInfographie.jsx";
import PageStocksGlobal from "./pages/PageStocks.jsx";
import PageIA from "./pages/PageIA.jsx";
import PageCalendrier from "./pages/PageCalendrier.jsx";
import Archives from "./pages/PageArchives.jsx";
import PageTarifs from "./pages/PageTarifs.jsx";
import AppelsOffres from "./pages/AppelsOffres.jsx";

export default function App() {
  const [page, setPage]             = useState("dashboard");
  const [projets, setProjets]       = useState(initProjets);
  const [factures, setFactures]     = useState(initFactures);
  const [commandes3d, setCmd3d]     = useState(initCommandes3d);
  const [clients, setClients]       = useState(initClients);
  const [archives, setArchives]     = useState(initArchives);
  const [modalProjet, setMP]        = useState(null);
  const [modalClientId, setMC]      = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showCreateProjet, setShowCreate] = useState(false);
  const [pageOrder, setPageOrder]   = useState(PAGES.filter(p=>p.key!=="btp").map(p=>p.key));
  const [dragging, setDragging]     = useState(null);
  const [dragOver, setDragOver]     = useState(null);
  const [darkMode, setDarkMode]     = useState(() => { try { return localStorage.getItem("empire-theme")==="dark"; } catch(e) { return false; } });
  const [user, setUser]             = useState({id:"demo", email:"admin@traiteur.fr"});
  const [profile, setProfile]       = useState({role:"admin", nom:"Direction"});
  const [authLoading, setAuthLoading] = useState(true);
  const [showLogin, setShowLogin]   = useState(false);
  const [showProfil, setShowProfil] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isMobile = useMobile();
  const isTablet = useTablet();

  useEffect(() => {
    applyTheme(darkMode);
    try { localStorage.setItem("empire-theme", darkMode?"dark":"light"); } catch(e) {}
    document.body.style.background = T.bg;
  }, [darkMode]);

  useEffect(()=>{
    const t={dashboard:"Tableau de bord",projets:"Chantiers",devis:"Devis",ao:"Appels d'Offres",archives:"Archives chantiers",finances:"Finances",crm:"Clients",btp:"Terrain",calendrier:"Planning",suivi:"Suivi client",stocks:"Matériaux",ia:"Assistant IA",poseur:"Mes chantiers"};
    document.title = (t[page]||"Empire")+"  BTP Pilotage";
  },[page]);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
        if (data) { setProfile(data); if (data?.page_order?.length) setPageOrder(data.page_order.filter(k=>k!=="btp")); }
        setShowLanding(false);
        loadData();
      }
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
        setProfile(data);
        if (data?.page_order?.length) setPageOrder(data.page_order.filter(k=>k!=="btp"));
        setShowLanding(false);
        loadData();
      } else { setProfile(null); }
    });
    return () => subscription.unsubscribe();
  }, []);

  // ── Synchro multi-onglets (Realtime) ─────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('empire-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projets' },
        () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'factures' },
        () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clients' },
        () => loadData())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [user]);

  const APP_ID = "traiteur";
  const loadData = async () => {
    const [{ data: cDb }, { data: pDb }, { data: fDb }, { data: cmd3dDb }] = await Promise.all([
      supabase.from("clients").select("*").eq("app_id", APP_ID).order("nom"),
      supabase.from("projets").select("*").eq("app_id", APP_ID).eq("archived", false).order("date_echeance"),
      supabase.from("factures").select("*").eq("app_id", APP_ID).order("date_echeance"),
      supabase.from("commandes_3d").select("*").eq("app_id", APP_ID).order("date_demande", {ascending:false}),
    ]);
    if (cDb?.length) setClients(cDb.map(c=>({id:c.id,nom:c.nom,ville:c.ville,contact:c.contact,email:c.email,tel:c.tel,siren:c.siren,type:c.type_client,acquisition:c.acquisition,ca:c.ca_total,notes:c.notes,pole:c.pole})));
    if (pDb?.length) setProjets(pDb.map(p=>({id:p.id,pole:p.pole,nom:p.nom,client:p.client_id,statut:p.statut,date:p.date_echeance,datedemande:p.date_demande,montant:p.montant,heures:p.heures,heuresSaisies:p.heures_saisies,avancement:p.avancement,responsable:p.responsable,adresse:p.adresse,desc:p.description,sav:p.sav,notesSav:p.notes_sav,categInfo:p.categ_info,dateConfirmee:!!p.date_confirmation})));
    if (fDb?.length) setFactures(fDb.map(f=>({id:f.id,client:f.client_id,pole:f.pole,desc:f.description,dateEmission:f.date_emise,dateEcheance:f.date_echeance,echeance:f.date_echeance,emise:f.date_emise,montant:f.montant,statut:f.statut})));
    if (cmd3dDb?.length) setCmd3d(cmd3dDb.map(c=>({id:c.id,client:c.client_id,statut:c.statut,service:c.service,date:c.date_demande,dateEcheance:c.date_echeance,ville:c.ville,montant:c.montant,benefice:c.benefice})));
  };

  const handleLogin = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setShowLogin(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null); setProfile(null);
    setShowLanding(true); setPage("dashboard");
  };

  // ── Audit log ──────────────────────────────────────────────────────────────
  const logAudit = async (action, details) => {
    if (!user) return;
    try {
      await supabase.from("audit_logs").insert({
        user_id: user.id,
        user_email: user.email,
        user_nom: profile?.nom || user.email,
        action,
        details,
        created_at: new Date().toISOString(),
      });
    } catch(e) { /* silencieux si table absente */ }
  };

  const saveProjetStatut     = async (id, v) => {
    await supabase.from("projets").update({statut:v}).eq("id",id);
    logAudit("statut_projet", `Projet #${id} → ${v}`);
  };
  const saveProjetAvancement = async (id, v) => {
    await supabase.from("projets").update({avancement:v}).eq("id",id);
    logAudit("avancement_projet", `Projet #${id} → ${v}%`);
  };
  const saveFactureStatut    = async (id, v) => { await supabase.from("factures").update({statut:v}).eq("id",id); };
  const saveClient = async (c) => {
    if (c.id && typeof c.id==="string") await supabase.from("clients").update({nom:c.nom,ville:c.ville,contact:c.contact,email:c.email,tel:c.tel,siren:c.siren,type_client:c.type,acquisition:c.acquisition,notes:c.notes,pole:c.pole}).eq("id",c.id);
    else await supabase.from("clients").insert({nom:c.nom,ville:c.ville,contact:c.contact,email:c.email,tel:c.tel,siren:c.siren,type_client:c.type,acquisition:c.acquisition,notes:c.notes,pole:c.pole,app_id:APP_ID});
    loadData();
  };

  const openClient = useCallback(id => setMC(id), []);
  const openProjet = useCallback(p  => setMP(p),  []);
  const liveProjet = modalProjet ? (projets.find(p=>p.id===modalProjet.id)||modalProjet) : null;

  const handleCreateProjet = async (newProjet) => {
    // Sauvegarder dans Supabase si connecté
    if (user) {
      await createProjetSupabase(newProjet);
    } else {
      setProjets(ps => [...ps, newProjet]);
    }
    setShowCreate(false);
  };

  const handleArchiver = async (projet) => {
    if (user) {
      await archiverProjetSupabase(projet);
    } else {
      const newArchive = {
        id: Date.now(), pole: projet.pole, nom: projet.nom, client: projet.client,
        dateDebut: projet.datedemande, dateFin: projet.date, montant: projet.montant,
        heuresSaisies: projet.heuresSaisies, responsable: projet.responsable,
        adresse: projet.adresse||null, desc: projet.desc, bilan:"",
        sav: projet.sav||false, notesSav: projet.sav?"Voir dossier SAV actif.":"", avancement:100,
      };
      setArchives(as=>[...as, newArchive]);
      setProjets(ps=>ps.filter(p=>p.id!==projet.id));
      setPage("archives");
    }
  };

  // Drag & drop nav
  const handleDragStart = (e, key) => { setDragging(key); e.dataTransfer.effectAllowed="move"; };
  const handleDragOver  = (e, key) => { e.preventDefault(); setDragOver(key); };
  const handleDrop      = (e, key) => {
    e.preventDefault();
    if (!dragging || dragging===key) { setDragging(null); setDragOver(null); return; }
    setPageOrder(order=>{
      const arr=[...order]; const fi=arr.indexOf(dragging); const ti=arr.indexOf(key);
      arr.splice(fi,1); arr.splice(ti,0,dragging);
      // Sauvegarder dans Supabase si connecté
      if (user) {
        supabase.from("profiles").update({page_order: arr}).eq("id", user.id).then(()=>{});
      }
      return arr;
    });
    setDragging(null); setDragOver(null);
  };

  // Pages selon rôle
  const PAGES_ADMIN  = PAGES;
  const PAGES_INVITE = PAGES.filter(p=>p.key==="dashboard");
  const rolePages = profile?.role==="poseur"  ? PAGES.filter(p=>["btp"].includes(p.key))
    : profile?.role==="invite"  ? PAGES_INVITE
    : PAGES_ADMIN;  // admin/test/demo voient tout
  const orderedPages = (profile?.role==="poseur" || profile?.role==="invite")
    ? rolePages
    : pageOrder.map(k=>PAGES_ADMIN.find(p=>p.key===k)).filter(Boolean);
  const currentPage = page;

  const [pagesVues, setPagesVues] = React.useState({});

  // Badges de notification par page — disparaissent après visite
  const pageBadges = React.useMemo(() => {
    const badges = {};
    const seen = (k) => pagesVues[k] && (Date.now() - pagesVues[k]) < 5*60*1000;
    // Finances : factures en retard
    if (!seen("finances")) {
      const n = factures.filter(f=>f.statut==="En retard").length;
      if (n > 0) badges["finances"] = n;
    }
    // Projets : deadlines dans 7 jours
    if (!seen("projets")) {
      const n = projets.filter(p=>{
        if (!p.date || p.statut==="Terminé") return false;
        return Math.ceil((new Date(p.date)-new Date())/86400000) <= 7;
      }).length;
      if (n > 0) badges["projets"] = n;
    }
    // BTP : chantiers en retard
    if (!seen("btp")) {
      const n = projets.filter(p=>p.pole==="btp"&&p.statut!=="Terminé"&&p.date&&new Date(p.date)<new Date()).length;
      if (n > 0) badges["btp"] = n;
    }
    // Archives : projets terminés non archivés
    if (!seen("archives")) {
      const n = projets.filter(p=>p.statut==="Terminé").length;
      if (n > 0) badges["archives"] = n;
    }
    return badges;
  }, [factures, projets, pagesVues]);

  // Search shortcut
  useEffect(()=>{
    const h=(e)=>{
      if((e.ctrlKey||e.metaKey)&&e.key==="k"){e.preventDefault();setShowSearch(true);}
      if(e.key==="Escape"){setShowSearch(false);}
    };
    window.addEventListener("keydown",h);
    return ()=>window.removeEventListener("keydown",h);
  },[]);

  return (
    <>
      <style>{css}</style>

      {showSearch && (
        <SearchOverlay projets={projets} factures={factures} commandes3d={commandes3d} clients={clients}
          onClose={()=>setShowSearch(false)}
          onOpenProjet={p=>{setMP(p);setShowSearch(false);}}
          onOpenClient={id=>{setMC(id);setShowSearch(false);}}
        />
      )}
      {showCreateProjet && <CreateProjetModal onClose={()=>setShowCreate(false)} onSave={handleCreateProjet}/>}
      {showProfil && user && (
        <ProfilModal user={user} profile={profile} onClose={()=>setShowProfil(false)} supabaseClient={supabase}/>
      )}
      {liveProjet && <ProjetModal projet={liveProjet} onClose={()=>setMP(null)} onOpenClient={openClient} setProjets={setProjets}/>}
      {modalClientId && <ClientModal clientId={modalClientId} clients={clients} onClose={()=>setMC(null)}/>}

      <ThemeCtx.Provider value={darkMode?"dark":"light"}>
      {/* ── LANDING PAGE INVITÉ ── */}
      {!user && showLanding && (
        <LandingPage
          onEnter={()=>{setShowLanding(false);setPage("dashboard");}}
          onLogin={()=>setShowLogin(true)}
          showLoginForm={showLogin}
          onLoginSubmit={handleLogin}
          onCloseLogin={()=>setShowLogin(false)}
        />
      )}

      {/* ── APP PRINCIPALE ── */}
      {(!showLanding || user) && <div style={{minHeight:"100vh",background:T.bg}}>

        {/* ── HEADER ── */}
        <div style={{background:T.ink,padding:"0 16px",position:"sticky",top:0,zIndex:500}}>
          <div style={{display:"flex",alignItems:"center",height:58,gap:0,maxWidth:"100%",margin:"0 auto"}}>

            {/* Hamburger mobile */}
            {isMobile && (
              <button onClick={()=>setMenuOpen(v=>!v)}
                style={{background:"none",border:"none",cursor:"pointer",color:T.inkFaint,fontSize:22,padding:"4px 8px",marginRight:8,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                {menuOpen?"✕":"☰"}
              </button>
            )}

            {/* Brand */}
            <div style={{marginRight:isMobile?0:20,display:"flex",alignItems:"baseline",gap:6,flexShrink:0}}>
              <span style={{fontFamily:"'Playfair Display',serif",fontSize:16,color:T.goldLight,fontWeight:400,letterSpacing:".04em"}}>Traiteur</span>
              {!isMobile&&<span style={{fontFamily:"Syne,sans-serif",fontSize:9,fontWeight:700,letterSpacing:".14em",textTransform:"uppercase",color:T.inkFaint}}>Événements</span>}
            </div>

            {/* Nav desktop */}
            {!isMobile && (
              <nav style={{display:"flex",gap:2,flex:1,flexWrap:"wrap"}}>
                {orderedPages.map(p=>(
                  <button key={p.key} draggable
                    onDragStart={e=>handleDragStart(e,p.key)}
                    onDragOver={e=>handleDragOver(e,p.key)}
                    onDrop={e=>handleDrop(e,p.key)}
                    onDragEnd={()=>{setDragging(null);setDragOver(null);}}
                    onClick={()=>setPage(p.key)}
                    className="tbtn"
                    style={{background:page===p.key?T.gold:dragOver===p.key?"rgba(184,149,74,.18)":"transparent",color:page===p.key?"#fff":T.inkFaint,fontWeight:page===p.key?700:500,borderRadius:6,fontSize:11,padding:"3px 7px",display:"flex",alignItems:"center",gap:3,opacity:dragging===p.key?.4:1,borderBottom:dragOver===p.key&&dragging!==p.key?`2px solid ${T.gold}`:"2px solid transparent",cursor:"grab",transition:"all .15s",flexShrink:0}}>
                    {/* Icône OU badge si notification */}
                    {pageBadges[p.key]>0
                      ? <span style={{background:page===p.key?"rgba(255,255,255,.22)":T.gold,color:"#fff",borderRadius:"50%",width:18,height:18,fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,boxShadow:page===p.key?"0 0 0 2px rgba(255,255,255,.4)":"none"}}>
                          {pageBadges[p.key]>9?"9+":pageBadges[p.key]}
                        </span>
                      : <span style={{display:"flex",alignItems:"center",opacity:.85}}>{p.icon}</span>
                    }
                    {!isMobile && <span style={{fontSize:11,letterSpacing:".01em"}}>{p.label}</span>}
                  </button>
                ))}
              </nav>
            )}

            {/* Titre page courante sur mobile */}
            {isMobile && (
              <span style={{flex:1,textAlign:"center",fontFamily:"Syne,sans-serif",fontSize:13,fontWeight:700,color:"#fff",letterSpacing:".04em"}}>
                {orderedPages.find(p=>p.key===currentPage)?.label||"Empire"}
              </span>
            )}

            {/* Droite header */}
            <div style={{display:"flex",gap:isMobile?6:8,alignItems:"center",flexShrink:0}}>
              {user && !isMobile && (
                <button onClick={()=>setShowSearch(true)} title="Rechercher (⌘K)"
                  style={{display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(255,255,255,.07)",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"6px 10px",cursor:"pointer",color:T.inkFaint}}>
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="6.5" cy="6.5" r="4.5"/><line x1="10" y1="10" x2="14" y2="14"/></svg>
                </button>
              )}
              <button onClick={()=>{setDarkMode(d=>{const next=!d;applyTheme(next);document.body.style.background=T.bg;try{localStorage.setItem("empire-theme",next?"dark":"light");}catch(e){}return next;});}} title={darkMode?"Mode clair":"Mode sombre"}
                style={{background:"rgba(255,255,255,.07)",border:"1px solid rgba(255,255,255,.12)",borderRadius:7,padding:"5px 9px",cursor:"pointer",color:T.inkFaint,fontSize:14,display:"flex",alignItems:"center",justifyContent:"center"}}>
                {darkMode?"☀️":"🌙"}
              </button>
              {!user && !showLogin && (
                <button onClick={()=>setShowLogin(true)}
                  style={{display:"flex",alignItems:"center",gap:7,background:"rgba(255,255,255,.07)",border:"1px solid rgba(255,255,255,.18)",borderRadius:8,padding:"6px 14px",cursor:"pointer",color:T.inkFaint,fontFamily:"Syne,sans-serif",fontSize:11,fontWeight:600,letterSpacing:".06em"}}>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>
                  {isMobile?"":"Connexion"}
                </button>
              )}
              {!user && showLogin && !isMobile && (
                <div style={{display:"flex",gap:6,alignItems:"center"}}>
                  <input type="email" placeholder="Email" id="li-email" style={{padding:"5px 10px",fontSize:12,fontFamily:"Syne,sans-serif",border:"1px solid rgba(255,255,255,.2)",borderRadius:7,background:"rgba(255,255,255,.08)",color:"#fff",outline:"none",width:150}}/>
                  <input type="password" placeholder="Mot de passe" id="li-pwd" style={{padding:"5px 10px",fontSize:12,fontFamily:"Syne,sans-serif",border:"1px solid rgba(255,255,255,.2)",borderRadius:7,background:"rgba(255,255,255,.08)",color:"#fff",outline:"none",width:130}}/>
                  <button onClick={async()=>{const e=document.getElementById("li-email").value;const p=document.getElementById("li-pwd").value;try{await handleLogin(e,p);}catch{alert("Identifiants incorrects");}}} style={{background:"#B8954A",color:"#fff",border:"none",borderRadius:7,padding:"5px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>OK</button>
                  <button onClick={()=>setShowLogin(false)} style={{background:"transparent",color:"#9B9088",border:"none",cursor:"pointer",fontSize:18,lineHeight:1}}>✕</button>
                </div>
              )}
              {user && (
                <div style={{display:"flex",gap:7,alignItems:"center"}}>
                  <button onClick={()=>setShowProfil(true)} title={profile?.nom||user?.email}
                    style={{width:30,height:30,borderRadius:"50%",background:profile?.role==="poseur"?T.btpPrimary:profile?.role==="test"?"#4A8A5A":T.gold,border:"none",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"#fff",fontFamily:"Syne,sans-serif",cursor:"pointer",flexShrink:0}}>
                    {profile?.role==="poseur"?"C":profile?.role==="test"?"T":(profile?.nom||user?.email||"?")[0].toUpperCase()}
                  </button>
                  {!isMobile&&<button onClick={handleLogout} style={{background:"rgba(255,255,255,.07)",border:"1px solid rgba(255,255,255,.12)",borderRadius:7,padding:"5px 11px",cursor:"pointer",color:T.inkFaint,fontSize:11,fontFamily:"Syne,sans-serif",letterSpacing:".03em"}}>Déconnexion</button>}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── MENU MOBILE DRAWER ── */}
        {isMobile && menuOpen && (
          <div style={{position:"fixed",top:52,left:0,right:0,bottom:0,background:"rgba(0,0,0,.6)",zIndex:490}} onClick={()=>setMenuOpen(false)}>
            <div style={{background:T.ink,width:280,height:"100%",padding:"16px 0",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
              {orderedPages.map(p=>(
                <button key={p.key} onClick={()=>{setPage(p.key);setMenuOpen(false);}}
                  style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 20px",background:page===p.key?"rgba(184,149,74,.15)":"transparent",border:"none",cursor:"pointer",color:page===p.key?T.gold:"rgba(255,255,255,.7)",fontFamily:"Syne,sans-serif",fontSize:14,fontWeight:page===p.key?700:400,borderLeft:page===p.key?`3px solid ${T.gold}`:"3px solid transparent",textAlign:"left"}}>
                  {p.icon}<span>{p.label}</span>
                </button>
              ))}
              {user && (
                <button onClick={handleLogout} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 20px",background:"transparent",border:"none",cursor:"pointer",color:"rgba(255,255,255,.4)",fontFamily:"Syne,sans-serif",fontSize:13,marginTop:8,borderTop:"1px solid rgba(255,255,255,.08)"}}>
                  Déconnexion
                </button>
              )}
              {!user && (
                <div style={{padding:"16px 20px",borderTop:"1px solid rgba(255,255,255,.08)",marginTop:8}}>
                  <input type="email" placeholder="Email" id="m-email" style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:"1px solid rgba(255,255,255,.15)",borderRadius:8,background:"rgba(255,255,255,.06)",color:"#fff",outline:"none",marginBottom:8,boxSizing:"border-box"}}/>
                  <input type="password" placeholder="Mot de passe" id="m-pwd" style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:"1px solid rgba(255,255,255,.15)",borderRadius:8,background:"rgba(255,255,255,.06)",color:"#fff",outline:"none",marginBottom:10,boxSizing:"border-box"}}/>
                  <button onClick={async()=>{const e=document.getElementById("m-email").value;const p=document.getElementById("m-pwd").value;try{await handleLogin(e,p);setMenuOpen(false);}catch{alert("Identifiants incorrects");}}} style={{width:"100%",background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"10px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>Se connecter</button>
                </div>
              )}
            </div>
          </div>
        )}

                {/* ── CONTENT ── */}
        <div style={{maxWidth:"100%",margin:"0 auto",padding:isMobile?"14px 12px":isTablet?"20px 24px":"26px 40px"}}>
          {currentPage==="dashboard"   && <Dashboard projets={projets} setProjets={setProjets} factures={factures} setFactures={setFactures} commandes3d={commandes3d} onOpenProjet={openProjet} onOpenClient={openClient}/>}
          {currentPage==="projets"     && <TableauxProjets projets={projets} setProjets={setProjets} commandes3d={commandes3d} setCommandes3d={setCmd3d} onOpenProjet={openProjet} onOpenClient={openClient} onArchiver={handleArchiver} onCreateProjet={()=>setShowCreate(true)}/>}
          {/* devis = onglet Finances, ao = onglet Projets */}
          {currentPage==="archives"    && <Archives projets={projets} archives={archives} setArchives={setArchives}/>}
          {currentPage==="finances"    && <FinancesTresorerie factures={factures} setFactures={setFactures} onOpenClient={openClient} clients={clients} projets={projets} commandes3d={commandes3d}/>}
          {currentPage==="crm"         && <CRM clients={clients} setClients={setClients} onOpenClient={openClient} onSaveClient={saveClient} projets={projets}/>}
                    {currentPage==="calendrier"  && <PageCalendrier projets={projets} factures={factures}/>}
          {/* suivi = onglet CRM */}
          {currentPage==="stocks"      && <PageStocksGlobal/>}
          {currentPage==="ia"          && <PageIA projets={projets} factures={factures} commandes3d={commandes3d} clients={clients}/>}
          {currentPage==="tarifs"     && <PageTarifs/>}
          {currentPage==="poseur"      && <PagePoseurMobile projets={projets} setProjets={setProjets} user={user} profile={profile} onSaveStatut={saveProjetStatut} onSaveAvancement={saveProjetAvancement} supabaseClient={supabase}/>}
          {!["dashboard","projets","devis","ao","archives","finances","crm","btp","calendrier","suivi","stocks","ia","poseur","tarifs"].includes(page) && (
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"60vh",gap:16,textAlign:"center"}}>
              <p style={{fontFamily:"'Playfair Display',serif",fontSize:72,color:T.border,fontWeight:400}}>404</p>
              <p style={{fontSize:18,color:T.ink,fontFamily:"'Playfair Display',serif"}}>Page introuvable</p>
              <button onClick={()=>setPage("dashboard")} style={{background:T.gold,color:"#fff",border:"none",borderRadius:10,padding:"11px 28px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700,marginTop:8}}>
                Retour au tableau de bord →
              </button>
            </div>
          )}
        </div>
      </div>}
      </ThemeCtx.Provider>
    </>
  );
}
