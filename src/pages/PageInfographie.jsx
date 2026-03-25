import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { CLIENT_TYPES, POLES, chantiersMap, initClients, initEquipes, initFluxInterpoles, initStocks, services, supabase } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, initVitrineProjects, VITRINE_CATS, initStatsVitrine, initModelsDevis, DEVIS_STATUTS, emptyLigne, _nextDevisNum, calcLigne, calcHT, calcTVA, calcTTC } from "../utils.jsx";
import { genererDevisPDF } from "../pdf-generators.jsx";
import { Card, ScrollTable, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, Modal, KpiCard } from "../components/UI.jsx";

function PageInfographie({isAdmin}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [projects, setProjects]     = useState(initVitrineProjects);
  const [servicesLocal, setSvcs]    = useState(services.map(s=>({...s})));
  const [cats, setCats]             = useState([...VITRINE_CATS]);
  const [filterCat, setFC]          = useState("Tous");
  const [favorisOnly, setFav]       = useState(false);
  const [tab, setTab]               = useState("vitrine");
  const [selectedProjet, setSel]    = useState(null);
  const [showForm, setShowForm]     = useState(false);
  const [editProjet, setEdit]       = useState(null);
  const [editService, setEditSvc]   = useState(null);
  const [lightbox, setLightbox]     = useState(null);
  const [dragId, setDragId]         = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [showCatForm, setShowCatForm] = useState(false);
  const [newCat, setNewCat]         = useState("");
  const [views, setViews]           = useState(() => Object.fromEntries(initVitrineProjects.map(p=>[p.id,Math.floor(Math.random()*80)+5])));
  const [likes, setLikes]           = useState(() => Object.fromEntries(initVitrineProjects.map(p=>[p.id,Math.floor(Math.random()*30)])));
  const [liked, setLiked]           = useState({});
  const [shareProjet, setShareProjet] = useState(null);
  const [copied, setCopied]         = useState(false);
  const [showBookGen, setShowBookGen] = useState(false);
  const [stats, setStats]           = useState(initStatsVitrine);
  const [editStats, setEditStats]   = useState(false);
  const [formStats, setFormStats]   = useState({...initStatsVitrine});

  const filtered = projects.filter(p=>
    (filterCat==="Tous"||p.categorie===filterCat) && (!favorisOnly||p.favori)
  );
  const enAvant = projects.find(p=>p.enAvant);

  const toggleFavori = (id,e) => { if(e) e.stopPropagation(); setProjects(ps=>ps.map(p=>p.id===id?{...p,favori:!p.favori}:p)); };
  const toggleLike   = (id,e) => { if(e) e.stopPropagation(); if(liked[id]) return; setLiked(l=>({...l,[id]:true})); setLikes(l=>({...l,[id]:(l[id]||0)+1})); };
  const openProjet   = (p) => { setSel(p); setViews(v=>({...v,[p.id]:(v[p.id]||0)+1})); };

  const saveProjet = (form) => {
    const tags   = form.tagsStr   ? form.tagsStr.split(",").map(t=>t.trim()).filter(Boolean)   : form.tags||[];
    const photos = form.photosStr ? form.photosStr.split("\n").map(u=>u.trim()).filter(Boolean) : form.photos||[];
    if (form.id) {
      setProjects(ps=>ps.map(p=>p.id===form.id?{...form,tags,photos}:p));
    } else {
      const np = {...form,id:Date.now(),tags,photos,favori:false};
      setProjects(ps=>[...ps,np]);
      setViews(v=>({...v,[np.id]:0}));
      setLikes(l=>({...l,[np.id]:0}));
    }
    setShowForm(false); setEdit(null);
  };

  const deleteProjet = (id) => { if(window.confirm("Supprimer ce projet du portfolio ?")) { setProjects(ps=>ps.filter(p=>p.id!==id)); setShowForm(false); setEdit(null); setSel(null); } };

  const saveService  = (svc) => { setSvcs(ss=>ss.map(s=>s.id===svc.id?svc:s)); setEditSvc(null); };
  const addService   = ()    => { const n={id:Date.now(),nom:"Nouveau service",pole:"info",tarif:0,unite:"heure",desc:"",actif:true}; setSvcs(ss=>[...ss,n]); setEditSvc(n); };
  const addCategory  = ()    => { if(newCat.trim()&&!cats.includes(newCat.trim())) { setCats(c=>[...c,newCat.trim()]); } setNewCat(""); setShowCatForm(false); };

  // Drag & drop
  const onDragStart = (e,id) => { setDragId(id); e.dataTransfer.effectAllowed="move"; };
  const onDragOver  = (e,id) => { e.preventDefault(); setDragOverId(id); };
  const onDrop      = (e,id) => {
    e.preventDefault();
    if (!dragId||dragId===id) { setDragId(null); setDragOverId(null); return; }
    setProjects(ps=>{
      const arr=[...ps]; const fi=arr.findIndex(p=>p.id===dragId); const ti=arr.findIndex(p=>p.id===id);
      const [item]=arr.splice(fi,1); arr.splice(ti,0,item); return arr;
    });
    setDragId(null); setDragOverId(null);
  };

  // Générer book PDF
  const genererBookPDF = () => {
    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"/><title>Portfolio Empire — ${new Date().getFullYear()}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Syne:wght@400;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0} body{font-family:Syne,sans-serif;color:#1E1A17;background:#fff}
.cover{min-height:100vh;background:#1E1A17;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:60px;page-break-after:always}
.cover h1{font-family:"Playfair Display",serif;font-size:56px;color:#B8954A;font-weight:400;letter-spacing:-.01em;margin-bottom:16px}
.cover p{font-size:16px;color:#9B9088;max-width:500px;line-height:1.7;margin-bottom:32px}
.cover .line{width:60px;height:2px;background:#B8954A;margin:24px auto}
.cover .year{font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#6B6259}
.project{padding:48px;page-break-after:always;border-bottom:2px solid #F0EBE3}
.proj-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;padding-bottom:20px;border-bottom:3px solid #B8954A}
.proj-num{font-size:48px;color:#ECE6DF;font-family:"Playfair Display",serif;font-weight:700;line-height:1;margin-right:20px;flex-shrink:0}
.proj-cat{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#9B9088;margin-bottom:8px}
.proj-title{font-family:"Playfair Display",serif;font-size:28px;font-weight:400;color:#1E1A17;line-height:1.3;margin-bottom:8px}
.proj-client{font-size:14px;color:#9B9088}
.proj-badges{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.badge{padding:4px 12px;border-radius:20px;font-size:11px;font-weight:700;font-family:Syne,sans-serif}
.proj-desc{font-size:14px;color:#6B6259;line-height:1.9;margin:24px 0;max-width:600px}
.tags{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
.tag{background:#F0EBE3;color:#6B6259;border-radius:6px;padding:4px 12px;font-size:11px}
.photo-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:24px}
.photo-grid img{width:100%;height:200px;object-fit:cover;border-radius:8px}
.footer-page{text-align:center;padding:20px;font-size:10px;color:#9B9088;border-top:1px solid #ECE6DF}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<div class="cover">
  <div class="year">${new Date().getFullYear()}</div>
  <div class="line"></div>
  <h1>Empire</h1>
  <p>Portfolio de réalisations — Visualisation 3D, Plans techniques, Identité visuelle & Animations<br/>Grand Est, France</p>
  <div class="line"></div>
  <p style="font-size:14px;color:#6B6259">${projects.length} projets  ${new Date().toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}</p>
</div>
${projects.filter(p=>p.favori||p.enAvant).map((p,i)=>`
<div class="project">
  <div class="proj-header">
    <div style="display:flex;align-items:flex-start">
      <div class="proj-num">0${i+1}</div>
      <div>
        <div class="proj-cat">${p.categorie}</div>
        <div class="proj-title">${p.titre}</div>
        <div class="proj-client">${p.client}  ${p.annee}</div>
        <div class="proj-badges">
          ${p.xxl?'<span class="badge" style="background:#1E1A17;color:#B8954A">XXL</span>':""}
          ${p.enAvant?'<span class="badge" style="background:#B8954A;color:#fff">★ À la une</span>':""}
        </div>
      </div>
    </div>
  </div>
  <div class="proj-desc">${p.description||""}</div>
  <div class="tags">${(p.tags||[]).map(t=>`<span class="tag">${t}</span>`).join("")}</div>
  ${p.photos?.length?`<div class="photo-grid">${p.photos.slice(0,4).map(u=>`<img src="${u}" alt="${p.titre}"/>`).join("")}</div>`:""}
</div>`).join("")}
<div class="footer-page">Empire Pilotage  Portfolio ${new Date().getFullYear()}  contact@empire-pilotage.fr  Grand Est, France</div>
</body></html>`;
    const w=window.open("","_blank");
    if(w){w.document.write(html);w.document.close();setTimeout(()=>w.print(),600);}
  };

  // ── Page de partage d'un projet ──────────────────────────────────────────
  // Composant onglet local
  const TabBtn = ({id, label}) => (
    <button onClick={()=>setTab(id)}
      style={{background:"none",border:"none",cursor:"pointer",padding:"9px 18px",
        fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:tab===id?700:400,
        color:tab===id?T.gold:T.inkMuted,
        borderBottom:tab===id?`2px solid ${T.gold}`:"2px solid transparent",
        marginBottom:-1,transition:"color .15s"}}>
      {label}
    </button>
  );

  if (shareProjet) {
    const shareUrl = `${window.location.origin}?projet=${shareProjet.id}`;
    return (
      <div style={{maxWidth:900,margin:"0 auto"}}>
        <button onClick={()=>setShareProjet(null)} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,color:T.inkMuted,marginBottom:24}}>← Retour au portfolio</button>

        {/* Hero grand format */}
        <div style={{borderRadius:16,overflow:"hidden",marginBottom:24,position:"relative",background:`linear-gradient(135deg,${shareProjet.couleur||T.infoPrimary}22,${shareProjet.couleur||T.infoPrimary}55)`,minHeight:400,display:"flex",alignItems:"center",justifyContent:"center"}}>
          {shareProjet.photos?.length ? (
            <img src={shareProjet.photos[0]} alt={shareProjet.titre} onClick={()=>setLightbox({photos:shareProjet.photos,idx:0})}
              style={{width:"100%",maxHeight:480,objectFit:"cover",cursor:"zoom-in",display:"block"}}/>
          ) : (
            <span style={{fontSize:120,opacity:.15}}>{shareProjet.categorie==="Visuel 3D"?"🎨":shareProjet.categorie==="Dessin technique"?"📐":shareProjet.categorie==="Vidéo 3D"?"🎬":"✏️"}</span>
          )}
          <div style={{position:"absolute",inset:0,background:"linear-gradient(to top,rgba(30,26,23,.8) 0%,transparent 60%)"}}/>
          <div style={{position:"absolute",bottom:28,left:32,right:32}}>
            <div style={{display:"flex",gap:8,marginBottom:10,flexWrap:"wrap"}}>
              <span style={{background:shareProjet.couleur||T.infoPrimary,color:"#fff",borderRadius:20,padding:"4px 14px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif"}}>{shareProjet.categorie}</span>
              {shareProjet.xxl&&<span style={{background:"#1E1A17",color:T.gold,borderRadius:20,padding:"4px 14px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif",border:`1px solid ${T.gold}`}}>✦ XXL</span>}
              {shareProjet.enAvant&&<span style={{background:T.gold,color:"#fff",borderRadius:20,padding:"4px 14px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif"}}>★ À la une</span>}
            </div>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:32,color:"#fff",fontWeight:400,lineHeight:1.3,marginBottom:6}}>{shareProjet.titre}</h1>
            <p style={{fontSize:14,color:"rgba(255,255,255,.7)"}}>{shareProjet.client}  {shareProjet.annee}</p>
          </div>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:24,marginBottom:24}}>
          {/* Description */}
          <div style={{background:T.surface,borderRadius:14,padding:"28px 32px",border:`1px solid ${T.border}`}}>
            <p style={{fontSize:11,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".1em",marginBottom:12,fontFamily:"Syne,sans-serif"}}>À propos de ce projet</p>
            <p style={{fontSize:15,color:T.inkMuted,lineHeight:1.9,marginBottom:20}}>{shareProjet.description}</p>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {shareProjet.tags?.map(t=>(
                <span key={t} style={{background:T.surfaceAlt,color:T.inkMuted,borderRadius:6,padding:"5px 13px",fontSize:12,fontFamily:"Syne,sans-serif"}}>{t}</span>
              ))}
            </div>
          </div>

          {/* Infos + actions */}
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{background:T.surface,borderRadius:14,padding:"20px 22px",border:`1px solid ${T.border}`}}>
              <p style={{fontSize:11,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".1em",marginBottom:14,fontFamily:"Syne,sans-serif"}}>Informations</p>
              {[["Client",shareProjet.client],["Année",shareProjet.annee],["Catégorie",shareProjet.categorie]].map(([l,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${T.borderLight}`}}>
                  <span style={{fontSize:12,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>{l}</span>
                  <span style={{fontSize:12,fontWeight:600,color:T.ink,fontFamily:"Syne,sans-serif"}}>{v}</span>
                </div>
              ))}
              <div style={{display:"flex",gap:16,marginTop:14}}>
                <div style={{textAlign:"center",flex:1}}>
                  <p style={{fontSize:20,fontWeight:700,color:T.ink,fontFamily:"'Playfair Display',serif"}}>{views[shareProjet.id]||0}</p>
                  <p style={{fontSize:10,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>vues</p>
                </div>
                <div style={{textAlign:"center",flex:1}}>
                  <p style={{fontSize:20,fontWeight:700,color:T.gold,fontFamily:"'Playfair Display',serif"}}>{likes[shareProjet.id]||0}</p>
                  <p style={{fontSize:10,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>j'aime</p>
                </div>
              </div>
            </div>

            {/* Partage */}
            <div style={{background:T.surface,borderRadius:14,padding:"20px 22px",border:`1px solid ${T.border}`}}>
              <p style={{fontSize:11,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".1em",marginBottom:12,fontFamily:"Syne,sans-serif"}}>Partager</p>
              <div style={{display:"flex",gap:6,marginBottom:10}}>
                <input value={shareUrl} readOnly style={{flex:1,padding:"7px 10px",fontSize:11,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:7,background:T.surfaceAlt,color:T.inkMuted,outline:"none"}}/>
                <button onClick={()=>{navigator.clipboard.writeText(shareUrl);setCopied(true);setTimeout(()=>setCopied(false),2000);}}
                  style={{background:copied?T.ok:T.gold,color:"#fff",border:"none",borderRadius:7,padding:"7px 12px",cursor:"pointer",fontSize:11,fontFamily:"Syne,sans-serif",fontWeight:700,flexShrink:0}}>
                  {copied?"✓":"Copier"}
                </button>
              </div>
              <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer"
                style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,background:"#0A66C2",color:"#fff",borderRadius:8,padding:"9px 14px",textDecoration:"none",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
                in Partager sur LinkedIn
              </a>
            </div>

            {/* Contact */}
            <a href={`mailto:contact@empire-pilotage.fr?subject=Projet similaire - ${shareProjet.categorie}&body=Bonjour,%0A%0AJ'ai vu votre réalisation "${shareProjet.titre}" et je souhaite discuter d'un projet similaire.%0A%0A`}
              style={{background:T.gold,color:"#fff",borderRadius:14,padding:"16px 20px",textDecoration:"none",fontSize:14,fontWeight:700,fontFamily:"Syne,sans-serif",textAlign:"center",display:"block"}}>
              📩 Contact pour projet similaire
            </a>
          </div>
        </div>

        {/* Galerie photos grand format */}
        {shareProjet.photos?.length > 1 && (
          <div style={{background:T.surface,borderRadius:14,padding:"28px 32px",border:`1px solid ${T.border}`,marginBottom:24}}>
            <p style={{fontSize:11,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".1em",marginBottom:16,fontFamily:"Syne,sans-serif"}}>Galerie complète</p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12}}>
              {shareProjet.photos.map((url,i)=>(
                <div key={i} onClick={()=>setLightbox({photos:shareProjet.photos,idx:i})}
                  style={{borderRadius:10,overflow:"hidden",height:200,cursor:"zoom-in",background:T.surfaceAlt}}>
                  <img src={url} alt={`${shareProjet.titre} ${i+1}`} style={{width:"100%",height:"100%",objectFit:"cover",transition:"transform .2s"}}
                    onMouseEnter={e=>e.target.style.transform="scale(1.05)"}
                    onMouseLeave={e=>e.target.style.transform="scale(1)"}
                    onError={e=>e.target.style.display="none"}/>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Lightbox ──────────────────────────────────────────────────────────────
  if (lightbox) return (
    <div onClick={()=>setLightbox(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.96)",zIndex:900,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <button onClick={e=>{e.stopPropagation();setLightbox(l=>({...l,idx:Math.max(0,l.idx-1)}));}}
        style={{position:"absolute",left:20,background:"rgba(255,255,255,.1)",border:"none",color:"#fff",fontSize:32,width:56,height:56,borderRadius:"50%",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"background .15s"}}
        disabled={lightbox.idx===0}
        onMouseEnter={e=>e.target.style.background="rgba(255,255,255,.2)"}
        onMouseLeave={e=>e.target.style.background="rgba(255,255,255,.1)"}>‹</button>
      <img src={lightbox.photos[lightbox.idx]} alt="" onClick={e=>e.stopPropagation()}
        style={{maxWidth:"88vw",maxHeight:"88vh",objectFit:"contain",borderRadius:8,boxShadow:"0 24px 80px rgba(0,0,0,.6)"}}/>
      <button onClick={e=>{e.stopPropagation();setLightbox(l=>({...l,idx:Math.min(l.photos.length-1,l.idx+1)}));}}
        style={{position:"absolute",right:20,background:"rgba(255,255,255,.1)",border:"none",color:"#fff",fontSize:32,width:56,height:56,borderRadius:"50%",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"background .15s"}}
        disabled={lightbox.idx===lightbox.photos.length-1}
        onMouseEnter={e=>e.target.style.background="rgba(255,255,255,.2)"}
        onMouseLeave={e=>e.target.style.background="rgba(255,255,255,.1)"}>›</button>
      <div style={{position:"absolute",bottom:20,left:"50%",transform:"translateX(-50%)",display:"flex",gap:8,alignItems:"center"}}>
        {lightbox.photos.map((_,i)=>(
          <div key={i} onClick={e=>{e.stopPropagation();setLightbox(l=>({...l,idx:i}));}}
            style={{width:i===lightbox.idx?24:8,height:8,borderRadius:4,background:i===lightbox.idx?"#B8954A":"rgba(255,255,255,.3)",cursor:"pointer",transition:"all .2s"}}/>
        ))}
      </div>
      <button onClick={()=>setLightbox(null)} style={{position:"absolute",top:20,right:20,background:"rgba(255,255,255,.1)",border:"none",color:"#fff",fontSize:20,width:40,height:40,borderRadius:"50%",cursor:"pointer"}}>✕</button>
    </div>
  );

  // ── Fiche détail projet ───────────────────────────────────────────────────
  if (selectedProjet) return (
    <div style={{maxWidth:900,margin:"0 auto"}}>
      <div style={{display:"flex",gap:10,marginBottom:24,alignItems:"center"}}>
        <button onClick={()=>setSel(null)} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,color:T.inkMuted}}>← Retour</button>
        <button onClick={()=>{setShareProjet(selectedProjet);setSel(null);}}
          style={{background:T.ink,color:T.goldLight,border:"none",borderRadius:8,padding:"8px 16px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,fontWeight:700,marginLeft:"auto"}}>
          ↗ Page de partage
        </button>
        {isAdmin&&<button onClick={()=>{setEdit(selectedProjet);setShowForm(true);setSel(null);}}
          style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,color:T.inkMuted}}>
          ✏ Modifier
        </button>}
      </div>

      <div style={{background:T.surface,borderRadius:16,overflow:"hidden",border:`1px solid ${T.border}`}}>
        <div style={{height:360,background:`linear-gradient(135deg,${selectedProjet.couleur||T.infoPrimary}22,${selectedProjet.couleur||T.infoPrimary}55)`,display:"flex",alignItems:"center",justifyContent:"center",position:"relative",overflow:"hidden"}}>
          {selectedProjet.photos?.length ? (
            <img src={selectedProjet.photos[0]} alt={selectedProjet.titre} onClick={()=>setLightbox({photos:selectedProjet.photos,idx:0})}
              style={{width:"100%",height:"100%",objectFit:"cover",cursor:"zoom-in",display:"block"}}/>
          ) : (
            <span style={{fontSize:100,opacity:.15}}>{selectedProjet.categorie==="Visuel 3D"?"🎨":selectedProjet.categorie==="Dessin technique"?"📐":selectedProjet.categorie==="Vidéo 3D"?"🎬":"✏️"}</span>
          )}
          <div style={{position:"absolute",inset:0,background:"linear-gradient(to top,rgba(30,26,23,.7) 0%,transparent 55%)"}}/>
          <div style={{position:"absolute",bottom:24,left:28,right:28}}>
            <div style={{display:"flex",gap:8,marginBottom:10,flexWrap:"wrap"}}>
              <span style={{background:selectedProjet.couleur||T.infoPrimary,color:"#fff",borderRadius:20,padding:"4px 14px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif"}}>{selectedProjet.categorie}</span>
              {selectedProjet.xxl&&<span style={{background:"#1E1A17",color:T.gold,borderRadius:20,padding:"4px 14px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif",border:`1px solid ${T.gold}`}}>✦ XXL</span>}
              {selectedProjet.enAvant&&<span style={{background:T.gold,color:"#fff",borderRadius:20,padding:"4px 14px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif"}}>★ À la une</span>}
              {(new Date().getFullYear()-selectedProjet.annee)<=0&&<span style={{background:T.ok,color:"#fff",borderRadius:20,padding:"4px 14px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif"}}>Nouveau</span>}
            </div>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:28,color:"#fff",fontWeight:400,lineHeight:1.3,marginBottom:6}}>{selectedProjet.titre}</h1>
            <p style={{fontSize:13,color:"rgba(255,255,255,.7)"}}>{selectedProjet.client}  {selectedProjet.annee}</p>
          </div>
        </div>

        <div style={{padding:"28px 32px"}}>
          <div style={{display:"flex",gap:16,alignItems:"center",marginBottom:20,flexWrap:"wrap"}}>
            <div style={{display:"flex",gap:12,alignItems:"center"}}>
              <span style={{fontSize:12,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>👁 {views[selectedProjet.id]||0} vues</span>
              <button onClick={(e)=>toggleLike(selectedProjet.id,e)}
                style={{background:liked[selectedProjet.id]?T.goldLight:T.surfaceAlt,border:`1px solid ${liked[selectedProjet.id]?T.gold:T.border}`,borderRadius:20,padding:"5px 14px",cursor:liked[selectedProjet.id]?"default":"pointer",fontSize:12,fontFamily:"Syne,sans-serif",color:liked[selectedProjet.id]?T.goldDark:T.inkMuted,fontWeight:700}}>
                ♥ {likes[selectedProjet.id]||0} j'aime{liked[selectedProjet.id]?"  Liké !":""}
              </button>
            </div>
            <div style={{marginLeft:"auto",display:"flex",gap:8}}>
              <button onClick={()=>toggleFavori(selectedProjet.id)}
                style={{background:selectedProjet.favori?T.goldLight:T.surfaceAlt,border:`1px solid ${selectedProjet.favori?T.gold:T.border}`,borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12,color:selectedProjet.favori?T.goldDark:T.inkMuted,fontFamily:"Syne,sans-serif",fontWeight:700}}>
                {selectedProjet.favori?"★ Favori":"☆ Ajouter"}
              </button>
              <button onClick={()=>{setShareProjet(selectedProjet);setSel(null);}}
                style={{background:T.ink,color:T.goldLight,border:"none",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
                ↗ Partager
              </button>
            </div>
          </div>

          <p style={{fontSize:15,color:T.inkMuted,lineHeight:1.9,marginBottom:20,maxWidth:700}}>{selectedProjet.description}</p>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:24}}>
            {selectedProjet.tags?.map(t=>(<span key={t} style={{background:T.surfaceAlt,color:T.inkMuted,borderRadius:6,padding:"4px 12px",fontSize:12,fontFamily:"Syne,sans-serif"}}>{t}</span>))}
          </div>

          {selectedProjet.photos?.length > 1 && (
            <div style={{marginBottom:24}}>
              <p style={{fontSize:11,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".08em",marginBottom:12,fontFamily:"Syne,sans-serif"}}>Galerie  {selectedProjet.photos.length} photos</p>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:8}}>
                {selectedProjet.photos.map((url,i)=>(
                  <div key={i} onClick={()=>setLightbox({photos:selectedProjet.photos,idx:i})}
                    style={{borderRadius:8,overflow:"hidden",height:110,cursor:"zoom-in",background:T.surfaceAlt,border:`1px solid ${T.border}`}}>
                    <img src={url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}} onError={e=>e.target.style.display="none"}/>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{background:T.surfaceAlt,borderRadius:12,padding:"20px 24px",border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
            <div>
              <p style={{fontSize:15,fontWeight:700,color:T.ink,fontFamily:"Syne,sans-serif",marginBottom:4}}>Intéressé par ce type de prestation ?</p>
              <p style={{fontSize:13,color:T.inkMuted}}>Contactez-nous pour discuter de votre projet.</p>
            </div>
            <a href={`mailto:contact@empire-pilotage.fr?subject=Projet similaire - ${selectedProjet.categorie}&body=Bonjour,%0A%0AJ'ai vu votre réalisation "${selectedProjet.titre}" et souhaite discuter d'un projet similaire.%0A%0A`}
              style={{background:T.gold,color:"#fff",borderRadius:10,padding:"12px 24px",textDecoration:"none",fontSize:13,fontWeight:700,fontFamily:"Syne,sans-serif",flexShrink:0,display:"block",textAlign:"center"}}>
              📩 Contact pour projet similaire
            </a>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Formulaire projet admin ───────────────────────────────────────────────
  if (showForm && isAdmin) {
    const init = editProjet||{titre:"",categorie:cats.filter(c=>c!=="Tous")[0]||"Visuel 3D",client:"",annee:new Date().getFullYear(),description:"",tagsStr:"",photosStr:"",couleur:T.infoPrimary,favori:false,enAvant:false,xxl:false};
    const [form,setForm] = React.useState({...init,tagsStr:(init.tags||[]).join(", "),photosStr:(init.photos||[]).join("\n")});
    return (
      <div>
        <button onClick={()=>{setShowForm(false);setEdit(null);}} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,color:T.inkMuted,marginBottom:20}}>← Annuler</button>
        <Card>
          <Stitle>{form.id?"Modifier le projet":"Nouveau projet vitrine"}</Stitle>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:14}}>
            {[["titre","Titre *","text"],["client","Client","text"],["annee","Année","number"]].map(([k,l,t])=>(
              <div key={k}>
                <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>{l}</label>
                <input type={t} value={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}
                  style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
              </div>
            ))}
            <div>
              <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Catégorie</label>
              <select value={form.categorie} onChange={e=>setForm(f=>({...f,categorie:e.target.value}))} className="sel" style={{width:"100%",padding:"9px 12px"}}>
                {cats.filter(c=>c!=="Tous").map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div style={{marginTop:14}}>
            <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Description</label>
            <textarea value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={4}
              style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none",resize:"vertical"}}/>
          </div>
          <div style={{marginTop:14}}>
            <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Tags (séparés par des virgules)</label>
            <input value={form.tagsStr} onChange={e=>setForm(f=>({...f,tagsStr:e.target.value}))} placeholder="3DS Max, Photoréalisme, Grand Est..."
              style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
          </div>
          <div style={{marginTop:14}}>
            <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>URLs photos (une par ligne)</label>
            <textarea value={form.photosStr} onChange={e=>setForm(f=>({...f,photosStr:e.target.value}))} rows={4}
              placeholder={"https://exemple.com/photo1.jpg\nhttps://exemple.com/photo2.jpg"}
              style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none",resize:"vertical"}}/>
            <p style={{fontSize:11,color:T.inkFaint,marginTop:4}}>Collez des URLs d'images (Supabase Storage, Imgur, etc.)</p>
          </div>
          <div style={{marginTop:14,display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
            <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,textTransform:"uppercase",letterSpacing:".07em"}}>Couleur :</label>
            {[T.infoPrimary,T.btpPrimary,T.print3dPrimary,T.gold,"#8A5A8A","#5A7A8A","#A05A30","#3A7A6A"].map(c=>(
              <button key={c} onClick={()=>setForm(f=>({...f,couleur:c}))}
                style={{width:24,height:24,borderRadius:"50%",background:c,border:form.couleur===c?`3px solid ${T.ink}`:"2px solid #fff",cursor:"pointer",boxShadow:"0 1px 3px rgba(0,0,0,.2)"}}/>
            ))}
          </div>
          <div style={{marginTop:14,display:"flex",gap:20,flexWrap:"wrap"}}>
            {[["enAvant","★ À la une"],["xxl","✦ Badge XXL"],["favori","☆ Favori"]].map(([k,l])=>(
              <label key={k} style={{display:"flex",alignItems:"center",gap:7,cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",color:T.inkMuted}}>
                <input type="checkbox" checked={!!form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.checked}))} style={{accentColor:T.gold,width:15,height:15}}/>
                {l}
              </label>
            ))}
          </div>
          <div style={{display:"flex",gap:10,marginTop:24,justifyContent:"flex-end"}}>
            {form.id&&<button onClick={()=>deleteProjet(form.id)} style={{background:T.dangerBg,border:`1px solid ${T.danger}`,borderRadius:8,padding:"9px 16px",cursor:"pointer",fontSize:12,color:T.danger,fontFamily:"Syne,sans-serif",fontWeight:700}}>Supprimer</button>}
            <button onClick={()=>saveProjet(form)} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 22px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              {form.id?"Enregistrer":"Ajouter au portfolio"}
            </button>
          </div>
        </Card>
      </div>
    );
  }

  // ── Formulaire service admin ──────────────────────────────────────────────
  if (editService && isAdmin) {
    const [form,setForm] = React.useState({...editService});
    return (
      <div>
        <button onClick={()=>setEditSvc(null)} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,color:T.inkMuted,marginBottom:20}}>← Annuler</button>
        <Card>
          <Stitle>Modifier le service</Stitle>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:14}}>
            <div><label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Nom</label>
              <input value={form.nom} onChange={e=>setForm(f=>({...f,nom:e.target.value}))} style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/></div>
            <div><label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Pôle</label>
              <select value={form.pole} onChange={e=>setForm(f=>({...f,pole:e.target.value}))} className="sel" style={{width:"100%",padding:"9px 12px"}}>
                <option value="info">Infographie</option><option value="btp">BTP</option><option value="print3d">Impression 3D</option>
              </select></div>
            <div><label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Tarif (€)</label>
              <input type="number" value={form.tarif} onChange={e=>setForm(f=>({...f,tarif:Number(e.target.value)}))} style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/></div>
            <div><label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Unité</label>
              <input value={form.unite} onChange={e=>setForm(f=>({...f,unite:e.target.value}))} placeholder="heure, forfait, m²..." style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/></div>
          </div>
          <div style={{marginTop:14}}><label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>Description</label>
            <input value={form.desc||""} onChange={e=>setForm(f=>({...f,desc:e.target.value}))} style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/></div>
          <div style={{display:"flex",gap:10,marginTop:20,justifyContent:"flex-end"}}>
            <button onClick={()=>{setSvcs(ss=>ss.filter(s=>s.id!==form.id));setEditSvc(null);}} style={{background:T.dangerBg,border:`1px solid ${T.danger}`,borderRadius:8,padding:"9px 16px",cursor:"pointer",fontSize:12,color:T.danger,fontFamily:"Syne,sans-serif",fontWeight:700}}>Supprimer</button>
            <button onClick={()=>saveService(form)} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 22px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>Enregistrer</button>
          </div>
        </Card>
      </div>
    );
  }

  // ── Vue principale ────────────────────────────────────────────────────────
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{borderBottom:`1px solid ${T.border}`,display:"flex",gap:2,alignItems:"center"}}>
        <TabBtn id="vitrine" label="◈ Projets vitrine"/>
        <TabBtn id="tarifs"  label="💰 Grille tarifaire"/>
        <div style={{marginLeft:"auto",display:"flex",gap:8,paddingBottom:1}}>
          {isAdmin && tab==="vitrine" && <>
            <button onClick={()=>setShowCatForm(v=>!v)}
              style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:11,fontFamily:"Syne,sans-serif",color:T.inkMuted}}>+ Catégorie</button>
            <button onClick={genererBookPDF}
              style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:11,fontFamily:"Syne,sans-serif",color:T.inkMuted}}>📄 Book PDF</button>
            <button onClick={()=>{setEdit(null);setShowForm(true);}}
              style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>✚ Ajouter</button>
          </>}
          {isAdmin && tab==="tarifs" && (
            <button onClick={addService} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>✚ Service</button>
          )}
        </div>
      </div>

      {/* Formulaire ajout catégorie */}
      {showCatForm && isAdmin && (
        <div style={{display:"flex",gap:8,alignItems:"center",background:T.surfaceAlt,borderRadius:10,padding:"12px 16px",border:`1px solid ${T.border}`}}>
          <input value={newCat} onChange={e=>setNewCat(e.target.value)} placeholder="Nom de la nouvelle catégorie..."
            onKeyDown={e=>e.key==="Enter"&&addCategory()}
            style={{flex:1,padding:"8px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:7,background:T.surface,color:T.ink,outline:"none"}}/>
          <button onClick={addCategory} style={{background:T.gold,color:"#fff",border:"none",borderRadius:7,padding:"8px 16px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>Ajouter</button>
          <button onClick={()=>setShowCatForm(false)} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:7,padding:"8px 12px",cursor:"pointer",fontSize:12,color:T.inkMuted}}>✕</button>
        </div>
      )}

      {tab==="vitrine" && (
        <div style={{display:"flex",flexDirection:"column",gap:20}}>

          {/* Projet à la une */}
          {enAvant && (
            <div onClick={()=>openProjet(enAvant)}
              style={{borderRadius:16,overflow:"hidden",position:"relative",height:280,cursor:"pointer",background:`linear-gradient(135deg,${enAvant.couleur||T.infoPrimary}22,${enAvant.couleur||T.infoPrimary}55)`}}
              onMouseEnter={e=>e.currentTarget.style.transform="scale(1.005)"}
              onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
              {enAvant.photos?.length&&<img src={enAvant.photos[0]} alt={enAvant.titre} style={{width:"100%",height:"100%",objectFit:"cover",position:"absolute",inset:0,display:"block"}} onError={e=>e.target.style.display="none"}/>}
              <div style={{position:"absolute",inset:0,background:"linear-gradient(to right,rgba(30,26,23,.85) 40%,transparent 100%)"}}/>
              <div style={{position:"absolute",top:20,left:24}}><span style={{background:T.gold,color:"#fff",borderRadius:20,padding:"5px 16px",fontSize:11,fontWeight:700,fontFamily:"Syne,sans-serif"}}>★ À la une</span></div>
              <div style={{position:"absolute",bottom:28,left:28,maxWidth:500}}>
                <p style={{fontSize:11,color:"rgba(255,255,255,.6)",textTransform:"uppercase",letterSpacing:".1em",marginBottom:6,fontFamily:"Syne,sans-serif"}}>{enAvant.categorie}</p>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:26,color:"#fff",fontWeight:400,lineHeight:1.3,marginBottom:8}}>{enAvant.titre}</h2>
                <p style={{fontSize:13,color:"rgba(255,255,255,.7)",lineHeight:1.7,marginBottom:12}}>{enAvant.description?.slice(0,120)}…</p>
                <span style={{fontSize:12,color:T.goldLight,fontFamily:"Syne,sans-serif",fontWeight:700}}>Voir le projet →</span>
              </div>
            </div>
          )}

          {/* Bandeau */}
          {(()=>(
              <div style={{background:`linear-gradient(135deg,${T.ink} 0%,#2A2420 100%)`,borderRadius:14,padding:"24px 32px",position:"relative",overflow:"hidden"}}>
                <div style={{position:"absolute",top:-30,right:-30,width:160,height:160,background:T.gold,borderRadius:"50%",opacity:.06}}/>
                {isAdmin&&!editStats&&<button onClick={()=>{setFormStats({...stats});setEditStats(true);}} style={{position:"absolute",top:14,right:14,background:"rgba(255,255,255,.1)",border:"none",borderRadius:6,padding:"4px 10px",cursor:"pointer",fontSize:11,color:"rgba(255,255,255,.6)",fontFamily:"Syne,sans-serif"}}>✏ Modifier</button>}
                <p style={{fontSize:10,fontWeight:700,letterSpacing:".14em",textTransform:"uppercase",color:T.gold,marginBottom:6}}>SASU Infographie  Empire Pilotage</p>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:24,color:"#fff",fontWeight:400,lineHeight:1.3,marginBottom:10}}>Nos réalisations en images</h2>
                <p style={{fontSize:13,color:"#9B9088",lineHeight:1.7,maxWidth:560,marginBottom:16}}>Visualisation 3D, plans techniques, identité visuelle et animations — Grand Est.</p>
                {!editStats ? (
                  <div style={{display:"flex",gap:24,flexWrap:"wrap"}}>
                    {[
                      [projects.length,"Projets réalisés"],
                      [stats.clients,"Clients"],
                      [stats.annees,"Années d'expérience"],
                      [`${stats.satisfaction}%`,"Satisfaction client"],
                    ].map(([v,l])=>(
                      <div key={l} style={{textAlign:"center"}}>
                        <p style={{fontSize:24,fontWeight:700,color:T.goldLight,fontFamily:"'Playfair Display',serif"}}>{v}</p>
                        <p style={{fontSize:10,color:"#9B9088",marginTop:2}}>{l}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}}>
                    {[["clients","Clients","number"],["annees","Années expérience","number"],["satisfaction","Satisfaction %","number"]].map(([k,l,t])=>(
                      <div key={k}>
                        <p style={{fontSize:9,color:"rgba(255,255,255,.5)",marginBottom:4,textTransform:"uppercase",letterSpacing:".08em"}}>{l}</p>
                        <input type={t} value={formStats[k]} onChange={e=>setFormStats(f=>({...f,[k]:Number(e.target.value)}))}
                          style={{width:80,padding:"6px 10px",fontSize:13,fontFamily:"Syne,sans-serif",border:"1px solid rgba(255,255,255,.2)",borderRadius:7,background:"rgba(255,255,255,.08)",color:"#fff",outline:"none"}}/>
                      </div>
                    ))}
                    <button onClick={()=>{setStats({...formStats});setEditStats(false);}} style={{background:T.gold,color:"#fff",border:"none",borderRadius:7,padding:"7px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>✓ OK</button>
                    <button onClick={()=>setEditStats(false)} style={{background:"rgba(255,255,255,.1)",color:"rgba(255,255,255,.6)",border:"none",borderRadius:7,padding:"7px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif"}}>✕</button>
                  </div>
                )}
              </div>
          ))()}

          {/* Filtres */}
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
            {cats.map(c=>(
              <button key={c} onClick={()=>setFC(c)}
                style={{background:filterCat===c?T.gold:T.surfaceAlt,color:filterCat===c?"#fff":T.inkMuted,border:`1px solid ${filterCat===c?T.gold:T.border}`,borderRadius:20,padding:"5px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:filterCat===c?700:400}}>
                {c}
              </button>
            ))}
            <button onClick={()=>setFav(v=>!v)}
              style={{marginLeft:"auto",background:favorisOnly?T.goldLight:T.surfaceAlt,border:`1px solid ${favorisOnly?T.gold:T.border}`,borderRadius:8,padding:"5px 12px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",color:favorisOnly?T.goldDark:T.inkMuted,fontWeight:favorisOnly?700:400}}>
              ★ Favoris uniquement
            </button>
          </div>

          {/* Hint drag admin */}
          {isAdmin && <p style={{fontSize:11,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>💡 Glissez les cartes pour réorganiser l'ordre du portfolio</p>}

          {/* Grille — identique à avant */}
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":isTablet?"repeat(2,1fr)":"repeat(3,1fr)",gap:16}}>
            {filtered.map(p=>(
              <div key={p.id}
                draggable={isAdmin}
                onDragStart={e=>onDragStart(e,p.id)}
                onDragOver={e=>onDragOver(e,p.id)}
                onDrop={e=>onDrop(e,p.id)}
                onDragEnd={()=>{setDragId(null);setDragOverId(null);}}
                onClick={()=>openProjet(p)}
                style={{background:T.surface,border:`2px solid ${dragOverId===p.id?T.gold:T.border}`,borderRadius:14,overflow:"hidden",cursor:"pointer",transition:"transform .15s,box-shadow .15s",opacity:dragId===p.id?.4:1}}
                onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,.12)";}}
                onMouseLeave={e=>{e.currentTarget.style.transform="none";e.currentTarget.style.boxShadow="none";}}>
                {/* Image */}
                <div style={{height:180,background:`linear-gradient(135deg,${p.couleur||T.infoPrimary}22,${p.couleur||T.infoPrimary}44)`,display:"flex",alignItems:"center",justifyContent:"center",position:"relative",overflow:"hidden"}}>
                  {p.photos?.length ? (
                    <img src={p.photos[0]} alt={p.titre} style={{width:"100%",height:"100%",objectFit:"cover"}} onError={e=>e.target.style.display="none"}/>
                  ) : (
                    <span style={{fontSize:52,opacity:.3}}>{p.categorie==="Visuel 3D"?"🎨":p.categorie==="Dessin technique"?"📐":p.categorie==="Vidéo 3D"?"🎬":"✏️"}</span>
                  )}
                  {/* Badges top gauche */}
                  <div style={{position:"absolute",top:8,left:10,display:"flex",gap:5,flexWrap:"wrap"}}>
                    <span style={{background:"rgba(0,0,0,.5)",color:"rgba(255,255,255,.8)",borderRadius:5,padding:"2px 8px",fontSize:10,fontFamily:"Syne,sans-serif"}}>{p.annee}</span>
                    {(new Date().getFullYear()-p.annee)<=0&&<span style={{background:T.ok,color:"#fff",borderRadius:5,padding:"2px 8px",fontSize:10,fontFamily:"Syne,sans-serif",fontWeight:700}}>Nouveau</span>}
                    {p.xxl&&<span style={{background:"#1E1A17",color:T.gold,borderRadius:5,padding:"2px 8px",fontSize:10,fontFamily:"Syne,sans-serif",fontWeight:700,border:`1px solid ${T.gold}`}}>XXL</span>}
                    {p.enAvant&&<span style={{background:T.gold,color:"#fff",borderRadius:5,padding:"2px 8px",fontSize:10,fontFamily:"Syne,sans-serif",fontWeight:700}}>★</span>}
                  </div>
                  {/* Badge catégorie bas gauche */}
                  <div style={{position:"absolute",bottom:8,left:10,display:"flex",gap:5}}>
                    <span className="pill" style={{background:p.couleur||T.infoPrimary,color:"#fff",fontSize:10,fontWeight:700}}>{p.categorie}</span>
                    {p.photos?.length>1&&<span style={{background:"rgba(0,0,0,.5)",color:"#fff",borderRadius:5,padding:"2px 7px",fontSize:10}}>📷{p.photos.length}</span>}
                  </div>
                  {/* Actions top droite */}
                  <div style={{position:"absolute",top:8,right:10,display:"flex",gap:5}}>
                    <button onClick={e=>toggleLike(p.id,e)}
                      style={{background:"rgba(0,0,0,.4)",border:"none",borderRadius:"50%",width:28,height:28,cursor:liked[p.id]?"default":"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",color:liked[p.id]?T.gold:"#fff"}}>
                      ♥
                    </button>
                    <button onClick={e=>{e.stopPropagation();toggleFavori(p.id,e);}}
                      style={{background:"rgba(0,0,0,.4)",border:"none",borderRadius:"50%",width:28,height:28,cursor:"pointer",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",color:p.favori?T.gold:"#fff"}}>
                      {p.favori?"★":"☆"}
                    </button>
                    {isAdmin&&<button onClick={e=>{e.stopPropagation();setEdit(p);setShowForm(true);}}
                      style={{background:"rgba(0,0,0,.4)",border:"none",borderRadius:"50%",width:28,height:28,cursor:"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"}}>
                      ✏
                    </button>}
                  </div>
                </div>
                {/* Contenu */}
                <div style={{padding:"14px 16px"}}>
                  <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:15,color:T.ink,fontWeight:400,lineHeight:1.4,marginBottom:4}}>{p.titre}</h3>
                  <p style={{fontSize:11,color:T.inkMuted,marginBottom:6}}>{p.client}</p>
                  <p style={{fontSize:12,color:T.inkFaint,lineHeight:1.6,marginBottom:10,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{p.description}</p>
                  <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:8}}>
                    {(p.tags||[]).slice(0,3).map(t=>(<span key={t} style={{background:T.surfaceAlt,color:T.inkMuted,borderRadius:5,padding:"2px 8px",fontSize:10}}>{t}</span>))}
                    {(p.tags||[]).length>3&&<span style={{color:T.inkFaint,fontSize:10}}>+{p.tags.length-3}</span>}
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{display:"flex",gap:10}}>
                      <span style={{fontSize:10,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>👁 {views[p.id]||0}</span>
                      <span style={{fontSize:10,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>♥ {likes[p.id]||0}</span>
                    </div>
                    <span style={{fontSize:11,color:T.infoPrimary,fontFamily:"Syne,sans-serif",fontWeight:600}}>Voir →</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filtered.length===0&&(
            <div style={{textAlign:"center",padding:"48px 0",color:T.inkFaint}}>
              <p style={{fontSize:32}}>◈</p>
              <p style={{fontSize:14,marginTop:12}}>Aucun projet dans cette catégorie.</p>
            </div>
          )}
        </div>
      )}

      {/* ── ONGLET TARIFS ── */}
      {tab==="tarifs" && (
        <div style={{display:"flex",flexDirection:"column",gap:20}}>
          <div style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:12,padding:"14px 18px"}}>
            <p style={{fontSize:12,color:T.inkMuted}}>Grille tarifaire de référence. {isAdmin&&<strong style={{color:T.gold}}>Cliquez sur un service pour le modifier.</strong>}</p>
          </div>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":isTablet?"repeat(2,1fr)":"repeat(3,1fr)",gap:14}}>
            {["info","btp","print3d"].map(pole=>{
              const ss=servicesLocal.filter(s=>s.pole===pole);
              const pol=POLES[pole];
              return (
                <div key={pole} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:"16px 18px",borderTop:`3px solid ${pol.color}`}}>
                  <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:12}}><PoleBadge pole={pole}/><span style={{fontSize:12,color:T.inkMuted}}>{ss.length} services</span></div>
                  {ss.map(s=>(
                    <div key={s.id} onClick={()=>isAdmin&&setEditSvc(s)}
                      style={{padding:"8px 0",borderBottom:`1px solid ${T.borderLight}`,cursor:isAdmin?"pointer":"default",borderRadius:4,paddingLeft:isAdmin?6:0}}
                      onMouseEnter={e=>{if(isAdmin)e.currentTarget.style.background=T.surfaceAlt;}}
                      onMouseLeave={e=>{if(isAdmin)e.currentTarget.style.background="transparent";}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                        <p style={{fontSize:12,fontWeight:600,color:T.ink,flex:1,paddingRight:8}}>{s.nom}{isAdmin&&<span style={{fontSize:10,color:T.inkFaint,marginLeft:4}}>✏</span>}</p>
                        <p style={{fontSize:13,fontWeight:700,color:T.gold,flexShrink:0}}>{s.tarif}€<span style={{fontSize:10,color:T.inkFaint,fontWeight:400}}>/{s.unite}</span></p>
                      </div>
                      <p style={{fontSize:11,color:T.inkFaint,marginTop:2}}>{s.desc}</p>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function PagePoseurMobile({projets, setProjets, user, profile, onSaveStatut, onSaveAvancement, supabaseClient}) {
  const mesProjets = projets.filter(p=>p.poseurId===profile?.id||p.pole==="btp");
  const [selProjet, setSelProjet] = useState(null);
  const [commentaire, setCommentaire] = useState("");
  const [commentaires, setCommentaires] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");

  useEffect(()=>{
    if(!selProjet) return;
    supabaseClient.from("projet_commentaires").select("*").eq("projet_id", selProjet.id)
      .order("created_at",{ascending:false}).then(({data})=>{ if(data) setCommentaires(data); });
  },[selProjet]);

  const envoyerCommentaire = async () => {
    if(!commentaire.trim()||!selProjet) return;
    await supabaseClient.from("projet_commentaires").insert({
      projet_id: selProjet.id, auteur_nom: profile?.nom||user?.email,
      role_auteur: profile?.role||"poseur", contenu: commentaire,
      auteur_id: user?.id,
    });
    setCommentaires(cs=>[{auteur_nom:profile?.nom||user?.email,contenu:commentaire,created_at:new Date().toISOString()},...cs]);
    setCommentaire("");
  };

  const uploaderPhoto = async (e, type) => {
    const file = e.target.files[0];
    if(!file||!selProjet||!supabaseClient) return;
    setUploading(true); setUploadMsg("Upload en cours...");
    const ext = file.name.split(".").pop();
    const path = `chantiers/${selProjet.id}/${type}_${Date.now()}.${ext}`;
    const { error } = await supabaseClient.storage.from("photos-chantier").upload(path, file);
    if(!error) {
      const { data: { publicUrl } } = supabaseClient.storage.from("photos-chantier").getPublicUrl(path);
      const col = type==="avant"?"photo_avant_url":type==="pendant"?"photo_pendant_url":"photo_fin_url";
      await supabaseClient.from("projets").update({[col]:publicUrl}).eq("id",selProjet.id);
      setUploadMsg("✓ Photo uploadée !");
    } else { setUploadMsg("Erreur upload — vérifiez le bucket Supabase Storage"); }
    setUploading(false);
    setTimeout(()=>setUploadMsg(""),3000);
  };

  if(!selProjet) return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <Card>
        <Stitle>Mes chantiers</Stitle>
        <p style={{fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif",marginBottom:16}}>
          Bonjour {profile?.nom||""}. Sélectionnez un chantier pour le mettre à jour.
        </p>
        {mesProjets.filter(p=>p.statut!=="Terminé").map(p=>{
          const jours=p.date?Math.ceil((new Date(p.date)-new Date())/86400000):null;
          return (
            <div key={p.id} onClick={()=>setSelProjet(p)} style={{padding:16,background:T.surfaceAlt,borderRadius:12,border:`1px solid ${T.border}`,marginBottom:8,cursor:"pointer"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                <p style={{fontSize:15,fontWeight:700,color:T.ink,fontFamily:"Syne,sans-serif"}}>{p.nom}</p>
                <span style={{fontSize:10,fontWeight:700,background:T.btpLight,color:T.btpPrimary,borderRadius:5,padding:"2px 8px",fontFamily:"Syne,sans-serif"}}>{p.statut}</span>
              </div>
              {p.adresse&&<p style={{fontSize:12,color:T.inkMuted,fontFamily:"Syne,sans-serif",marginBottom:6}}>📍 {p.adresse}</p>}
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <div style={{flex:1,height:6,background:T.border,borderRadius:3,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${p.avancement}%`,background:p.avancement===100?T.ok:T.btpPrimary,borderRadius:3}}/>
                </div>
                <span style={{fontSize:12,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>{p.avancement}%</span>
                {jours!==null&&<span style={{fontSize:11,fontWeight:700,color:jours<=7?T.danger:T.inkFaint,fontFamily:"Syne,sans-serif"}}>J-{jours}</span>}
              </div>
            </div>
          );
        })}
        {mesProjets.filter(p=>p.statut!=="Terminé").length===0&&(
          <p style={{color:T.inkFaint,fontSize:13,fontFamily:"Syne,sans-serif",textAlign:"center",padding:"20px 0"}}>Aucun chantier en cours</p>
        )}
      </Card>
    </div>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16,maxWidth:600,margin:"0 auto"}}>
      <button onClick={()=>setSelProjet(null)} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,color:T.inkMuted,alignSelf:"flex-start"}}>← Retour</button>

      <Card>
        <p style={{fontSize:18,fontWeight:700,color:T.ink,fontFamily:"Syne,sans-serif",marginBottom:4}}>{selProjet.nom}</p>
        {selProjet.adresse&&<p style={{fontSize:12,color:T.inkMuted,fontFamily:"Syne,sans-serif",marginBottom:16}}>📍 {selProjet.adresse}</p>}

        {/* Statut */}
        <div style={{marginBottom:16}}>
          <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".07em"}}>Statut</label>
          <select value={selProjet.statut} onChange={e=>{
            const v=e.target.value;
            setSelProjet(s=>({...s,statut:v}));
            setProjets(ps=>ps.map(x=>x.id===selProjet.id?{...x,statut:v}:x));
            if(onSaveStatut) onSaveStatut(selProjet.id,v);
          }} className="sel" style={{width:"100%",padding:"10px 12px",fontSize:14}}>
            {["À faire","Planifié","En cours","Terminé"].map(s=><option key={s}>{s}</option>)}
          </select>
        </div>

        {/* Avancement */}
        <div style={{marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
            <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,textTransform:"uppercase",letterSpacing:".07em"}}>Avancement</label>
            <span style={{fontSize:14,fontWeight:700,color:T.gold,fontFamily:"Syne,sans-serif"}}>{selProjet.avancement}%</span>
          </div>
          <input type="range" min={0} max={100} value={selProjet.avancement}
            onChange={e=>{
              const v=Number(e.target.value);
              setSelProjet(s=>({...s,avancement:v}));
              setProjets(ps=>ps.map(x=>x.id===selProjet.id?{...x,avancement:v}:x));
              if(onSaveAvancement) onSaveAvancement(selProjet.id,v);
            }}
            style={{width:"100%",accentColor:T.gold}}/>
          <div style={{height:8,background:T.border,borderRadius:4,overflow:"hidden",marginTop:6}}>
            <div style={{height:"100%",width:`${selProjet.avancement}%`,background:selProjet.avancement===100?T.ok:T.gold,borderRadius:4,transition:"width .2s"}}/>
          </div>
        </div>

        {/* Upload photos */}
        <div style={{marginBottom:16}}>
          <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:8,textTransform:"uppercase",letterSpacing:".07em"}}>Photos chantier</label>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {[["avant","📷 Avant"],["pendant","📸 Pendant"],["fin","✅ Fin"]].map(([type,label])=>(
              <label key={type} style={{flex:1,minWidth:90,display:"flex",flexDirection:"column",alignItems:"center",gap:4,background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"10px 8px",cursor:"pointer"}}>
                <span style={{fontSize:20}}>{label.split(" ")[0]}</span>
                <span style={{fontSize:11,color:T.inkMuted,fontFamily:"Syne,sans-serif",fontWeight:600}}>{label.split(" ")[1]}</span>
                <input type="file" accept="image/*" capture="environment" onChange={e=>uploaderPhoto(e,type)} style={{display:"none"}}/>
              </label>
            ))}
          </div>
          {uploadMsg&&<p style={{fontSize:12,color:T.ok,fontFamily:"Syne,sans-serif",marginTop:8,fontWeight:700}}>{uploadMsg}</p>}
        </div>
      </Card>

      {/* Commentaires */}
      <Card>
        <Stitle>Commentaires</Stitle>
        <div style={{display:"flex",gap:8,marginBottom:12}}>
          <input value={commentaire} onChange={e=>setCommentaire(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&envoyerCommentaire()}
            placeholder="Votre commentaire..."
            style={{flex:1,padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
          <button onClick={envoyerCommentaire} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 14px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>Envoyer</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {commentaires.map((c,i)=>(
            <div key={i} style={{background:T.surfaceAlt,borderRadius:8,padding:"10px 12px",border:`1px solid ${T.border}`}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{fontSize:11,fontWeight:700,color:T.ink,fontFamily:"Syne,sans-serif"}}>{c.auteur_nom}</span>
                <span style={{fontSize:10,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>{new Date(c.created_at).toLocaleDateString("fr-FR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</span>
              </div>
              <p style={{fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>{c.contenu}</p>
            </div>
          ))}
          {commentaires.length===0&&<p style={{color:T.inkFaint,fontSize:13,fontFamily:"Syne,sans-serif",textAlign:"center",padding:"10px 0"}}>Aucun commentaire</p>}
        </div>
      </Card>
    </div>
  );
}

export { PageInfographie, PagePoseurMobile };
