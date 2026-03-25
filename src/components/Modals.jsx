import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { supabase, POLES, CLIENT_TYPES, initClients, initProjets, initCommandes3d, initFactures, services } from "../data.js";
const BTP_TRAVAUX_CATS = ["Terrassement","Fondations","Maçonnerie","Charpente","Couverture","Ravalement","Cloisons","Carrelage","Peinture","Électricité","Plomberie","Rénovation","Autre"];
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, DEVIS_STATUTS, emptyLigne, _nextDevisNum, calcLigne, calcHT, calcTVA, calcTTC, STATUTS_AO, PIECES_DOSSIER, calcScore, DOC_TYPE_ICONS, PHOTO_TYPE_COLORS } from "../utils.jsx";
import { genererDevisPDF } from "../pdf-generators.jsx";
import { Card, ScrollTable, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, Modal, MHead, IBox } from "./UI.jsx";

function ProjetModal({projet, onClose, onOpenClient, setProjets}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const client = getClient(projet.client);
  const [heures, setHeures] = useState(projet.heuresSaisies);
  const renta = heures > 0 ? Math.round(projet.montant / heures) : null;
  const save = () => { setProjets(ps => ps.map(p => p.id===projet.id?{...p,heuresSaisies:heures}:p)); onClose(); };
  return (
    <Modal onClose={onClose}>
      <MHead title={projet.nom} subtitle={projet.desc} onClose={onClose} accent={<PoleBadge pole={projet.pole}/>}/>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:10,marginBottom:18}}>
        <IBox label="Client"><button className="lbtn" onClick={()=>{onClose();onOpenClient(projet.client);}} style={{color:T.gold,textDecoration:"underline",fontWeight:600}}>{client?.nom}</button></IBox>
        <IBox label="Statut"><StatutBadge statut={projet.statut}/></IBox>
        <IBox label="Structure">{projet.structure==="sasu"?"SASU Infographie":"BTP Associé"}</IBox>
        <IBox label="Date demande">{fmtDate(projet.datedemande)}</IBox>
        <IBox label="Échéance">{fmtDate(projet.date)}</IBox>
        <IBox label="Montant"><strong style={{fontSize:18,color:T.gold}}>{fmt(projet.montant)}</strong></IBox>
        {projet.adresse && <IBox label="Adresse chantier" span>{projet.adresse}</IBox>}
        {projet.sav && <IBox label="SAV"><span style={{color:T.danger,fontWeight:700}}>⚠ Dossier SAV actif</span></IBox>}
      </div>
      {projet.pole !== "btp" && (
        <div style={{background:T.surfaceAlt,borderRadius:10,padding:"14px 16px",marginBottom:16}}>
          <p style={{fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:8}}>Heures saisies</p>
          <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:10}}>
            <input type="number" className="inp" value={heures} min={0} onChange={e=>setHeures(Number(e.target.value))}/>
            <span style={{fontSize:12,color:T.inkMuted}}>/ {projet.heures}h estimées</span>
            {renta && <span style={{fontSize:12,color:T.ok,fontWeight:700}}>→ {renta} €/h</span>}
            <button onClick={save} style={{background:T.gold,color:"#fff",border:"none",borderRadius:7,padding:"5px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:600,marginLeft:"auto"}}>Enregistrer</button>
          </div>
          <ProgressBar pct={Math.round((heures/projet.heures)*100)} color={heures>projet.heures?T.danger:T.gold}/>
        </div>
      )}
      <div style={{marginBottom:16}}>
        <p style={{fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:6}}>Avancement projet</p>
        <ProgressBar pct={projet.avancement} color={projet.avancement===100?T.ok:T.infoPrimary}/>
      </div>
      <div style={{paddingTop:14,borderTop:`1px solid ${T.border}`,display:"flex",justifyContent:"flex-end"}}>
        <button
          onClick={()=>generateDevisPDF(projet, client)}
          style={{display:"flex",alignItems:"center",gap:7,background:T.ink,color:T.goldLight,border:"none",borderRadius:8,padding:"9px 18px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:600}}>
          ⬇ Générer devis PDF
        </button>
      </div>
    </Modal>
  );
}

// ─── CLIENT MODAL ────────────────────────────────────────────────────────────

function CreateProjetModal({onClose, onSave}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const emptyForm = {
    pole:"info", structure:"sasu", categInfo:"Dessin technique", nom:"",
    client:1, statut:"À faire", datedemande: new Date().toISOString().slice(0,10),
    date:"", montant:0, heures:0, heuresSaisies:0, responsable:"SASU Infographie",
    desc:"", avancement:0, adresse:"", dateConfirmee:false, sav:false,
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const handleSave = () => {
    if (!form.nom.trim()) return alert("Le nom du projet est obligatoire.");
    if (!form.date)        return alert("L'échéance est obligatoire.");
    onSave({...form, id: Date.now(), montant: Number(form.montant), heures: Number(form.heures)});
    onClose();
  };

  const fieldStyle = {fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 12px",background:T.surfaceAlt,color:T.ink,width:"100%"};
  const labelStyle = {fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:5,display:"block"};

  return (
    <Modal onClose={onClose} wide>
      <MHead title="Nouveau projet" subtitle="Remplissez les informations du dossier" onClose={onClose}
        accent={<PoleBadge pole={form.pole}/>}/>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:14}}>

        <div style={{gridColumn:"1/-1"}}>
          <label style={labelStyle}>Nom du projet *</label>
          <input style={{...fieldStyle,fontSize:15,fontWeight:600}} value={form.nom} onChange={e=>set("nom",e.target.value)} placeholder="Ex: Columbarium extension Block D"/>
        </div>

        <div>
          <label style={labelStyle}>Pôle</label>
          <select style={fieldStyle} value={form.pole} onChange={e=>{set("pole",e.target.value); set("structure",e.target.value==="btp"?"btp":"sasu"); set("responsable",e.target.value==="btp"?"BTP Associé":"SASU Infographie");}}>
            <option value="info">Second Œuvre</option>
            <option value="btp">Gros Œuvre</option>
          </select>
        </div>

        {form.pole==="info" && (
          <div>
            <label style={labelStyle}>Catégorie infographie</label>
            <select style={fieldStyle} value={form.categInfo} onChange={e=>set("categInfo",e.target.value)}>
              {BTP_TRAVAUX_CATS.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
        )}

        <div>
          <label style={labelStyle}>Client</label>
          <select style={fieldStyle} value={form.client} onChange={e=>set("client",Number(e.target.value))}>
            {initClients.map(c=><option key={c.id} value={c.id}>{c.nom}</option>)}
          </select>
        </div>

        <div>
          <label style={labelStyle}>Statut initial</label>
          <select style={fieldStyle} value={form.statut} onChange={e=>set("statut",e.target.value)}>
            {["À faire","Planifié","En cours"].map(s=><option key={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label style={labelStyle}>Date de la demande</label>
          <input type="date" style={fieldStyle} value={form.datedemande} onChange={e=>set("datedemande",e.target.value)}/>
        </div>

        <div>
          <label style={labelStyle}>Échéance *</label>
          <input type="date" style={fieldStyle} value={form.date} onChange={e=>set("date",e.target.value)}/>
        </div>

        <div>
          <label style={labelStyle}>Montant estimé (€ HT)</label>
          <input type="number" style={fieldStyle} value={form.montant} min={0} onChange={e=>set("montant",e.target.value)} placeholder="0"/>
        </div>

        <div>
          <label style={labelStyle}>Heures estimées</label>
          <input type="number" style={fieldStyle} value={form.heures} min={0} onChange={e=>set("heures",e.target.value)} placeholder="0"/>
        </div>

        <div style={{gridColumn:"1/-1"}}>
          <label style={labelStyle}>Description</label>
          <textarea style={{...fieldStyle,resize:"vertical",minHeight:80,lineHeight:1.6}} value={form.desc} onChange={e=>set("desc",e.target.value)} placeholder="Détails du projet, livrables attendus..."/>
        </div>

        {form.pole==="btp" && (
          <div style={{gridColumn:"1/-1"}}>
            <label style={labelStyle}>Adresse du chantier</label>
            <input style={fieldStyle} value={form.adresse} onChange={e=>set("adresse",e.target.value)} placeholder="Ex: 12 rue des Lilas, 57000 Metz"/>
          </div>
        )}

        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <input type="checkbox" id="confirm" checked={form.dateConfirmee} onChange={e=>set("dateConfirmee",e.target.checked)} style={{cursor:"pointer",accentColor:T.gold,width:15,height:15}}/>
          <label htmlFor="confirm" style={{fontSize:13,color:T.inkMuted,cursor:"pointer"}}>Date confirmée par tous les acteurs</label>
        </div>

        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <input type="checkbox" id="sav" checked={form.sav} onChange={e=>set("sav",e.target.checked)} style={{cursor:"pointer",accentColor:T.danger,width:15,height:15}}/>
          <label htmlFor="sav" style={{fontSize:13,color:T.inkMuted,cursor:"pointer"}}>Dossier SAV</label>
        </div>

      </div>

      <div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:24,paddingTop:18,borderTop:`1px solid ${T.border}`}}>
        <button onClick={onClose} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"9px 20px",cursor:"pointer",fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>Annuler</button>
        <button onClick={handleSave} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 24px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>✚ Créer le projet</button>
      </div>
    </Modal>
  );
}

// ─── SEARCH OVERLAY ──────────────────────────────────────────────────────────

function ClientModal({clientId, clients, onClose}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const client = clients ? clients.find(c=>c.id===clientId) : initClients.find(c=>c.id===clientId);
  if (!client) return null;
  const ct = CLIENT_TYPES[client.type];
  const projetsClient = initProjets.filter(p => p.client===clientId && p.pole!=="print3d");
  const cmdsClient    = initCommandes3d.filter(c => c.client===clientId);
  const facturesClient= initFactures.filter(f => f.client===clientId);
  return (
    <Modal onClose={onClose}>
      <MHead title={client.nom} subtitle={client.ville} onClose={onClose} accent={<span className="pill" style={{background:ct.bg,color:ct.color}}>{ct.label}</span>}/>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:10,marginBottom:18}}>
        <IBox label="Contact">{client.contact}</IBox>
        <IBox label="SIREN">{client.siren}</IBox>
        <IBox label="Acquisition">{client.acquisition}</IBox>
        <IBox label="Dernière commande">{fmtDate(client.derniereCommande)}</IBox>
        <IBox label="CA total généré"><strong style={{fontSize:18,color:T.gold}}>{fmt(client.ca)}</strong></IBox>
        {client.notes && <IBox label="Notes" span><span style={{color:T.inkMuted}}>{client.notes}</span></IBox>}
      </div>
      {projetsClient.length>0 && <>
        <p style={{fontSize:11,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint,marginBottom:8}}>Projets</p>
        {projetsClient.map(p=>(
          <div key={p.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:`1px solid ${T.borderLight}`}}>
            <div style={{display:"flex",gap:8,alignItems:"center"}}><PoleBadge pole={p.pole}/><span style={{fontSize:13,fontWeight:600}}>{p.nom}</span></div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}><StatutBadge statut={p.statut}/><strong style={{color:T.gold,fontSize:13}}>{fmt(p.montant)}</strong></div>
          </div>
        ))}
      </>}
      {cmdsClient.length>0 && <>
        <p style={{fontSize:11,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint,marginTop:14,marginBottom:8}}>Commandes 3D</p>
        {cmdsClient.map(c=>(
          <div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:`1px solid ${T.borderLight}`}}>
            <span style={{fontSize:12,fontFamily:"monospace",color:T.inkMuted}}>{c.id}</span>
            <div style={{display:"flex",gap:8,alignItems:"center"}}><StatutBadge statut={c.statut}/><strong style={{color:T.gold,fontSize:13}}>{fmt(c.montant)}</strong></div>
          </div>
        ))}
      </>}
    </Modal>
  );
}

// ─── EQUIPE MODAL ────────────────────────────────────────────────────────────

function EquipeModal({membre, onClose}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const structLabel = membre.structure==="sasu"?"SASU Infographie":"BTP Associé";
  const typeLabel   = membre.type==="sasu"?"SASU":membre.type==="societe"?"Société":membre.type==="ae"?"Auto-entrepreneur":"—";
  return (
    <Modal onClose={onClose}>
      <MHead title={membre.nom} subtitle={membre.role} onClose={onClose}
        accent={<span className="pill" style={{background:membre.structure==="sasu"?T.infoLight:T.btpLight, color:membre.structure==="sasu"?T.infoPrimary:T.btpPrimary}}>{structLabel}</span>}/>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:10,marginBottom:18}}>
        <IBox label="Email"><a href={`mailto:${membre.email}`} style={{color:T.gold}}>{membre.email}</a></IBox>
        <IBox label="Téléphone">{membre.tel}</IBox>
        <IBox label="Lieu">{membre.lieu}</IBox>
        <IBox label="Type structure">{typeLabel}</IBox>
        <IBox label="Tarif horaire"><strong style={{fontSize:18,color:T.gold}}>{membre.tarifHoraire} €/h</strong></IBox>
        <IBox label="Disponibilité"><span style={{color:membre.dispo?T.ok:T.danger,fontWeight:700}}>{membre.dispo?"Disponible":"En mission"}</span></IBox>
        {membre.siret && <IBox label="SIRET">{membre.siret}</IBox>}
        {membre.siren && <IBox label="SIREN">{membre.siren}</IBox>}
        {membre.notes && <IBox label="Notes" span><span style={{color:T.inkMuted}}>{membre.notes}</span></IBox>}
      </div>
    </Modal>
  );
}

// ─── KPI CARD ─────────────────────────────────────────────────────────────────

function ClientFormModal({client, onClose, onSave}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const isNew = !client;
  const emptyForm = {
    nom:"", ville:"", contact:"", siren:"", type:"public", pole:"btp",
    acquisition:"", ca:0, derniereCommande:new Date().toISOString().slice(0,10), notes:"",
  };
  const [form, setForm] = useState(client ? {...client} : emptyForm);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const handleSave = () => {
    if (!form.nom.trim()) return alert("Le nom est obligatoire.");
    onSave(isNew ? {...form, id:_nextClientId++, ca:Number(form.ca)||0} : {...form, ca:Number(form.ca)||0});
    onClose();
  };

  const fs = {fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 12px",background:T.surfaceAlt,color:T.ink,width:"100%"};
  const ls = {fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:5,display:"block"};

  return (
    <Modal onClose={onClose} wide>
      <MHead title={isNew?"Nouveau client":"Modifier le client"} subtitle={isNew?"Ajouter une fiche client":form.nom} onClose={onClose}/>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:13}}>
        <div style={{gridColumn:"1/-1"}}>
          <label style={ls}>Nom / Raison sociale *</label>
          <input style={{...fs,fontWeight:600,fontSize:15}} value={form.nom} onChange={e=>set("nom",e.target.value)} placeholder="Ex: Mairie de Nancy"/>
        </div>
        <div>
          <label style={ls}>Ville</label>
          <input style={fs} value={form.ville} onChange={e=>set("ville",e.target.value)} placeholder="Nancy (54)"/>
        </div>
        <div>
          <label style={ls}>Type de client</label>
          <select style={fs} value={form.type} onChange={e=>set("type",e.target.value)}>
            {Object.entries(CLIENT_TYPES).map(([k,ct])=><option key={k} value={k}>{ct.label}</option>)}
          </select>
        </div>
        <div>
          <label style={ls}>Pôle principal</label>
          <select style={fs} value={form.pole} onChange={e=>set("pole",e.target.value)}>
            <option value="btp">Gros Œuvre</option>
            <option value="info">Second Œuvre</option>
            <option value="print3d">Rénovation</option>
          </select>
        </div>
        <div>
          <label style={ls}>Source d'acquisition</label>
          <input style={fs} value={form.acquisition} onChange={e=>set("acquisition",e.target.value)} placeholder="Appel d'offres, recommandation..."/>
        </div>
        <div>
          <label style={ls}>Contact (nom + tel)</label>
          <input style={fs} value={form.contact} onChange={e=>set("contact",e.target.value)} placeholder="M. Dupont — 06 00 00 00 00"/>
        </div>
        <div>
          <label style={ls}>SIREN</label>
          <input style={fs} value={form.siren} onChange={e=>set("siren",e.target.value)} placeholder="9 chiffres" maxLength={9}/>
        </div>
        <div>
          <label style={ls}>Dernière commande</label>
          <input type="date" style={fs} value={form.derniereCommande} onChange={e=>set("derniereCommande",e.target.value)}/>
        </div>
        <div>
          <label style={ls}>CA total généré (€)</label>
          <input type="number" style={fs} value={form.ca} min={0} onChange={e=>set("ca",e.target.value)}/>
        </div>
        <div style={{gridColumn:"1/-1"}}>
          <label style={ls}>Notes internes</label>
          <textarea style={{...fs,resize:"vertical",minHeight:70,lineHeight:1.6}} value={form.notes} onChange={e=>set("notes",e.target.value)} placeholder="Infos utiles, habitudes de paiement, contexte..."/>
        </div>
      </div>
      <div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:22,paddingTop:16,borderTop:`1px solid ${T.border}`}}>
        <button onClick={onClose} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"9px 20px",cursor:"pointer",fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>Annuler</button>
        <button onClick={handleSave} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 24px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>
          {isNew?"✚ Créer le client":"✓ Enregistrer"}
        </button>
      </div>
    </Modal>
  );
}

// ─── CRM ─────────────────────────────────────────────────────────────────────

function AOModal({ao, onClose, onSave}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [data, setData]   = useState({...ao});
  const [tab,  setTab]    = useState("detail"); // detail | checklist
  const set = (k,v) => setData(d=>({...d,[k]:v}));
  const togglePiece = (pid) => setData(d=>({...d, pieces:{...d.pieces,[pid]:!d.pieces[pid]}}));

  const score   = calcScore(data);
  const jours   = Math.ceil((new Date(data.dateLimite)-new Date())/86400000);
  const pctDone = Math.round(Object.values(data.pieces).filter(Boolean).length / PIECES_DOSSIER.length * 100);

  const scoreColor = score>=7?T.ok:score>=4?T.warn:T.danger;
  const joursColor = jours<7?T.danger:jours<14?T.warn:T.ok;

  const fieldStyle = {fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 12px",background:T.surfaceAlt,color:T.ink,width:"100%"};
  const labelStyle = {fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:5,display:"block"};

  return (
    <Modal onClose={onClose} wide>
      <MHead
        title={data.titre}
        subtitle={`${data.acheteur}  ${data.ville}`}
        onClose={onClose}
        accent={
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
            <StatutBadge statut={data.statut}/>
            <span style={{fontSize:11,fontWeight:700,color:scoreColor,background:score>=7?T.okBg:score>=4?T.warnBg:T.dangerBg,borderRadius:5,padding:"2px 9px"}}>
              {"★".repeat(Math.round(score/2))}{"☆".repeat(5-Math.round(score/2))} {score}/10
            </span>
            <span style={{fontSize:11,fontWeight:700,color:joursColor,background:jours<7?T.dangerBg:jours<14?T.warnBg:T.okBg,borderRadius:5,padding:"2px 9px"}}>
              {jours>0?`J-${jours}`:`Dépassé`}
            </span>
          </div>
        }
      />

      {/* Tabs */}
      <div style={{display:"flex",gap:4,marginBottom:20,borderBottom:`1px solid ${T.border}`,paddingBottom:0}}>
        {[["detail","📋 Détail & Suivi"],["checklist","✅ Checklist dossier"]].map(([t,l])=>(
          <button key={t} onClick={()=>setTab(t)} style={{
            background:"none",border:"none",cursor:"pointer",padding:"8px 16px",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:tab===t?700:400,
            color:tab===t?T.gold:T.inkMuted,borderBottom:tab===t?`2px solid ${T.gold}`:"2px solid transparent",marginBottom:-1
          }}>{l}</button>
        ))}
        {tab==="checklist" && (
          <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8,paddingBottom:8}}>
            <div style={{width:120,height:7,background:T.border,borderRadius:4,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${pctDone}%`,background:pctDone===100?T.ok:T.gold,borderRadius:4,transition:"width .3s"}}/>
            </div>
            <span style={{fontSize:11,fontWeight:700,color:pctDone===100?T.ok:T.inkMuted}}>{pctDone}% complété</span>
          </div>
        )}
      </div>

      {tab==="detail" && (
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:12}}>
          <div style={{gridColumn:"1/-1"}}>
            <label style={labelStyle}>Titre</label>
            <input style={{...fieldStyle,fontWeight:600}} value={data.titre} onChange={e=>set("titre",e.target.value)}/>
          </div>
          <div>
            <label style={labelStyle}>Acheteur public</label>
            <input style={fieldStyle} value={data.acheteur} onChange={e=>set("acheteur",e.target.value)}/>
          </div>
          <div>
            <label style={labelStyle}>Ville</label>
            <input style={fieldStyle} value={data.ville} onChange={e=>set("ville",e.target.value)}/>
          </div>
          <div>
            <label style={labelStyle}>Source</label>
            <select style={fieldStyle} value={data.source} onChange={e=>set("source",e.target.value)}>
              {["BOAMP","Marchés Publics","PLACE","Consultation directe","Autre"].map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Référence</label>
            <input style={fieldStyle} value={data.reference} onChange={e=>set("reference",e.target.value)}/>
          </div>
          <div>
            <label style={labelStyle}>Date limite *</label>
            <input type="date" style={fieldStyle} value={data.dateLimite} onChange={e=>set("dateLimite",e.target.value)}/>
          </div>
          <div>
            <label style={labelStyle}>Montant estimé (€)</label>
            <input type="number" style={fieldStyle} value={data.montantEstime} onChange={e=>set("montantEstime",Number(e.target.value))}/>
          </div>
          <div>
            <label style={labelStyle}>Statut</label>
            <select style={fieldStyle} value={data.statut} onChange={e=>set("statut",e.target.value)}>
              {STATUTS_AO.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
          {data.url && (
            <div style={{gridColumn:"1/-1"}}>
              <label style={labelStyle}>Lien BOAMP / source</label>
              <a href={data.url} target="_blank" rel="noopener noreferrer"
                style={{fontSize:12,color:T.gold,textDecoration:"underline",wordBreak:"break-all"}}>{data.url}</a>
            </div>
          )}
          <div style={{gridColumn:"1/-1"}}>
            <label style={labelStyle}>Description de l'AO</label>
            <textarea style={{...fieldStyle,resize:"vertical",minHeight:70,lineHeight:1.6}} value={data.description} onChange={e=>set("description",e.target.value)}/>
          </div>
          <div style={{gridColumn:"1/-1"}}>
            <label style={labelStyle}>Notes de suivi internes</label>
            <textarea style={{...fieldStyle,resize:"vertical",minHeight:80,lineHeight:1.6}} value={data.notes} onChange={e=>set("notes",e.target.value)} placeholder="Avancement, contacts, points bloquants..."/>
          </div>

          {/* Score détaillé */}
          <div style={{gridColumn:"1/-1",background:T.surfaceAlt,borderRadius:10,padding:"14px 16px"}}>
            <p style={{fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:10}}>Détail du score de pertinence</p>
            <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:6}}>
              {[
                ["Columbarium / funéraire mentionné", /(columbarium|cinéraire|funér|sépultur|tombale|memorial|cimetière)/i.test(data.titre+" "+(data.description||""))],
                ["Ouvrage BTP / pose / terrassement",  /(ouvrage|construction|pose|terrassement|maçon|béton|granit|btp)/i.test(data.titre+" "+(data.description||""))],
                ["Visuels 3D / maquette requis",        /(visuel|3d|maquette|rendu|modelis|infograph|cao|bim)/i.test(data.titre+" "+(data.description||""))],
                ["Montant ≥ 30 000 €",                  data.montantEstime>=30000],
                ["Montant ≥ 80 000 €",                  data.montantEstime>=80000],
                ["Délai ≥ 14 jours",                    jours>=14],
              ].map(([label,ok])=>(
                <div key={label} style={{display:"flex",gap:7,alignItems:"center"}}>
                  <span style={{fontSize:13,flexShrink:0}}>{ok?"✅":"⬜"}</span>
                  <span style={{fontSize:12,color:ok?T.ink:T.inkFaint}}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab==="checklist" && (
        <div>
          <p style={{fontSize:12,color:T.inkMuted,marginBottom:16,lineHeight:1.6}}>
            Cochez les pièces du dossier au fur et à mesure de leur préparation.
          </p>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {PIECES_DOSSIER.map(p=>(
              <div key={p.id} onClick={()=>togglePiece(p.id)}
                style={{display:"flex",gap:12,alignItems:"center",padding:"11px 16px",borderRadius:9,cursor:"pointer",
                  background:data.pieces[p.id]?T.okBg:T.surfaceAlt,border:`1px solid ${data.pieces[p.id]?T.ok:T.border}`,transition:"all .15s"}}>
                <span style={{fontSize:16,flexShrink:0}}>{data.pieces[p.id]?"✅":"⬜"}</span>
                <span style={{fontSize:13,fontWeight:data.pieces[p.id]?600:400,color:data.pieces[p.id]?T.ok:T.ink,textDecoration:data.pieces[p.id]?"none":"none"}}>
                  {p.label}
                </span>
                {p.id==="assur" && <span style={{fontSize:10,color:T.btpPrimary,background:T.btpLight,borderRadius:4,padding:"1px 7px",marginLeft:"auto"}}>BTP uniquement</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:22,paddingTop:16,borderTop:`1px solid ${T.border}`}}>
        <button onClick={onClose} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"9px 20px",cursor:"pointer",fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>Annuler</button>
        <button onClick={()=>{onSave(data);onClose();}} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 24px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>Enregistrer</button>
      </div>
    </Modal>
  );
}

// ─── AO CREATE MODAL ─────────────────────────────────────────────────────────

function AOCreateModal({onClose, onSave}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const emptyPieces = Object.fromEntries(PIECES_DOSSIER.map(p=>[p.id,false]));
  const [data, setData] = useState({
    titre:"", acheteur:"", ville:"", source:"BOAMP", reference:"", url:"",
    statut:"Veille", datePublication:new Date().toISOString().slice(0,10),
    dateLimite:"", montantEstime:0, description:"", notes:"", pieces:emptyPieces,
  });
  const set = (k,v) => setData(d=>({...d,[k]:v}));
  const fieldStyle = {fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 12px",background:T.surfaceAlt,color:T.ink,width:"100%"};
  const labelStyle = {fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:5,display:"block"};
  const handleSave = () => {
    if (!data.titre.trim()) return alert("Le titre est obligatoire.");
    if (!data.dateLimite)   return alert("La date limite est obligatoire.");
    onSave({...data, id:Date.now(), montantEstime:Number(data.montantEstime)});
    onClose();
  };
  return (
    <Modal onClose={onClose} wide>
      <MHead title="Nouvel appel d'offres" subtitle="Ajouter un AO à surveiller ou en cours" onClose={onClose}/>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:12}}>
        <div style={{gridColumn:"1/-1"}}>
          <label style={labelStyle}>Intitulé de l'AO *</label>
          <input style={{...fieldStyle,fontWeight:600}} value={data.titre} onChange={e=>set("titre",e.target.value)} placeholder="Ex: Aménagement columbarium — Phase 3"/>
        </div>
        <div><label style={labelStyle}>Acheteur public</label><input style={fieldStyle} value={data.acheteur} onChange={e=>set("acheteur",e.target.value)} placeholder="Ville de Nancy"/></div>
        <div><label style={labelStyle}>Ville / Département</label><input style={fieldStyle} value={data.ville} onChange={e=>set("ville",e.target.value)} placeholder="Nancy (54)"/></div>
        <div><label style={labelStyle}>Source</label>
          <select style={fieldStyle} value={data.source} onChange={e=>set("source",e.target.value)}>
            {["BOAMP","Marchés Publics","PLACE","Consultation directe","Autre"].map(s=><option key={s}>{s}</option>)}
          </select>
        </div>
        <div><label style={labelStyle}>Référence</label><input style={fieldStyle} value={data.reference} onChange={e=>set("reference",e.target.value)} placeholder="2025-XXX-000"/></div>
        <div><label style={labelStyle}>Date limite *</label><input type="date" style={fieldStyle} value={data.dateLimite} onChange={e=>set("dateLimite",e.target.value)}/></div>
        <div><label style={labelStyle}>Montant estimé (€)</label><input type="number" style={fieldStyle} value={data.montantEstime} min={0} onChange={e=>set("montantEstime",e.target.value)}/></div>
        <div style={{gridColumn:"1/-1"}}><label style={labelStyle}>Lien / URL source</label><input style={fieldStyle} value={data.url} onChange={e=>set("url",e.target.value)} placeholder="https://www.boamp.fr/..."/></div>
        <div style={{gridColumn:"1/-1"}}><label style={labelStyle}>Description de l'AO</label><textarea style={{...fieldStyle,resize:"vertical",minHeight:70}} value={data.description} onChange={e=>set("description",e.target.value)}/></div>
        <div style={{gridColumn:"1/-1"}}><label style={labelStyle}>Notes internes</label><textarea style={{...fieldStyle,resize:"vertical",minHeight:60}} value={data.notes} onChange={e=>set("notes",e.target.value)} placeholder="Premier contact, points clés..."/></div>
      </div>
      <div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:22,paddingTop:16,borderTop:`1px solid ${T.border}`}}>
        <button onClick={onClose} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"9px 20px",cursor:"pointer",fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>Annuler</button>
        <button onClick={handleSave} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 24px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>✚ Ajouter l'AO</button>
      </div>
    </Modal>
  );
}

// ─── PAGE APPELS D'OFFRES ─────────────────────────────────────────────────────

function ArchiveModal({archive, onClose}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const client = getClient(archive.client);
  const [tab, setTab] = useState("recap");
  const rentaH = archive.heuresSaisies>0 ? Math.round(archive.montant/archive.heuresSaisies) : null;

  const tabBtn = (key, label) => (
    <button onClick={()=>setTab(key)} style={{
      background:"none", border:"none", cursor:"pointer", padding:"8px 16px",
      fontSize:13, fontFamily:"Syne,sans-serif", fontWeight:tab===key?700:400,
      color:tab===key?T.gold:T.inkMuted,
      borderBottom:tab===key?`2px solid ${T.gold}`:"2px solid transparent", marginBottom:-1
    }}>{label}</button>
  );

  return (
    <Modal onClose={onClose} wide>
      <MHead
        title={archive.nom}
        subtitle={`Terminé le ${fmtDate(archive.dateFin)}  ${client?.nom}`}
        onClose={onClose}
        accent={
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <PoleBadge pole={archive.pole}/>
            <span className="pill" style={{background:T.okBg,color:T.ok}}>✓ Archivé</span>
            {archive.sav && <span className="pill" style={{background:T.dangerBg,color:T.danger}}>⚠ SAV actif</span>}
          </div>
        }
      />

      <div style={{display:"flex",gap:2,marginBottom:20,borderBottom:`1px solid ${T.border}`}}>
        {tabBtn("recap","📊 Récap")}
        {tabBtn("docs","📁 Documents")}
        {tabBtn("photos","🖼 Photos")}
        {archive.accesPosteur && tabBtn("poseur","🔧 Accès poseur")}
        {archive.sav && tabBtn("sav","🔴 SAV")}
      </div>

      {tab==="recap" && (
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:10}}>
          <IBox label="Client">{client?.nom} — {client?.ville}</IBox>
          <IBox label="Pôle"><PoleBadge pole={archive.pole}/></IBox>
          <IBox label="Période">{fmtDate(archive.dateDebut)} → {fmtDate(archive.dateFin)}</IBox>
          <IBox label="Responsable">{archive.responsable}</IBox>
          <IBox label="Montant facturé"><strong style={{fontSize:18,color:T.gold}}>{fmt(archive.montant)}</strong></IBox>
          <IBox label="Rentabilité">{rentaH ? <strong style={{color:T.ok}}>{rentaH} €/h</strong> : "—"}<span style={{fontSize:11,color:T.inkFaint,marginLeft:6}}>({archive.heuresSaisies}h saisies)</span></IBox>
          {archive.adresse && <IBox label="Adresse chantier" span>{archive.adresse}</IBox>}
          <IBox label="Description" span><span style={{color:T.inkMuted,lineHeight:1.6,display:"block"}}>{archive.desc}</span></IBox>
          <IBox label="Bilan projet" span>
            <span style={{color:T.ink,lineHeight:1.6,display:"block",fontStyle:"italic"}}>"{archive.bilan}"</span>
          </IBox>
        </div>
      )}

      {tab==="docs" && (
        <div>
          <p style={{fontSize:12,color:T.inkMuted,marginBottom:14}}>Documents archivés pour ce projet. En production réelle, ces fichiers seront stockés sur Supabase Storage / S3.</p>
          {archive.docs.length===0 ? (
            <div style={{textAlign:"center",padding:"32px 0",color:T.inkFaint}}>
              <p style={{fontSize:24}}>📁</p><p style={{fontSize:13,marginTop:8}}>Aucun document archivé.</p>
            </div>
          ) : archive.docs.map((d,i)=>(
            <div key={i} style={{display:"flex",gap:12,alignItems:"center",padding:"12px 16px",borderRadius:10,background:T.surfaceAlt,marginBottom:8,border:`1px solid ${T.border}`}}>
              <span style={{fontSize:22}}>{DOC_TYPE_ICONS[d.type]||"📎"}</span>
              <div style={{flex:1}}>
                <p style={{fontSize:13,fontWeight:600,color:T.ink}}>{d.nom}</p>
                <p style={{fontSize:11,color:T.inkFaint,marginTop:2}}>Type : {d.type}</p>
              </div>
              <button style={{background:T.ink,color:T.goldLight,border:"none",borderRadius:7,padding:"5px 14px",cursor:"pointer",fontSize:11,fontFamily:"Syne,sans-serif",fontWeight:600,opacity:d.url?1:.4}}>
                {d.url?"Télécharger":"Non uploadé"}
              </button>
            </div>
          ))}
          <div style={{marginTop:16,padding:"14px 16px",background:T.surfaceAlt,borderRadius:10,border:`2px dashed ${T.border}`,textAlign:"center",cursor:"pointer"}}>
            <p style={{fontSize:13,color:T.inkFaint}}>+ Glisser-déposer un fichier (PDF, ZIP, DWG...)</p>
            <p style={{fontSize:11,color:T.inkFaint,marginTop:4}}>Fonctionnalité disponible en version hébergée</p>
          </div>
        </div>
      )}

      {tab==="photos" && (
        <div>
          {archive.photos.length===0 ? (
            <div style={{textAlign:"center",padding:"32px 0",color:T.inkFaint}}>
              <p style={{fontSize:36}}>🖼</p><p style={{fontSize:13,marginTop:8}}>Aucune photo archivée pour ce projet.</p>
            </div>
          ) : (
            <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":isTablet?"repeat(2,1fr)":"repeat(3,1fr)",gap:12}}>
              {archive.photos.map((p,i)=>(
                <div key={i} style={{borderRadius:10,overflow:"hidden",border:`1px solid ${T.border}`,background:T.surfaceAlt}}>
                  <div style={{height:140,background:`linear-gradient(135deg, ${PHOTO_TYPE_COLORS[p.type]||T.border}33, ${T.surfaceAlt})`,display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <span style={{fontSize:40}}>🖼</span>
                  </div>
                  <div style={{padding:"10px 12px"}}>
                    <p style={{fontSize:12,fontWeight:700,color:T.ink}}>{p.nom}</p>
                    <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
                      <span className="pill" style={{background:PHOTO_TYPE_COLORS[p.type]?`${PHOTO_TYPE_COLORS[p.type]}22`:T.surfaceAlt,color:PHOTO_TYPE_COLORS[p.type]||T.inkMuted,fontSize:10}}>{p.type}</span>
                      <span style={{fontSize:10,color:T.inkFaint}}>{fmtDate(p.date)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div style={{marginTop:16,padding:"14px 16px",background:T.surfaceAlt,borderRadius:10,border:`2px dashed ${T.border}`,textAlign:"center",cursor:"pointer"}}>
            <p style={{fontSize:13,color:T.inkFaint}}>+ Ajouter des photos (avant / pendant / après)</p>
            <p style={{fontSize:11,color:T.inkFaint,marginTop:4}}>Fonctionnalité disponible en version hébergée</p>
          </div>
        </div>
      )}

      {tab==="poseur" && archive.accesPosteur && (
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div style={{background:T.infoLight,border:`1px solid ${T.infoPrimary}`,borderRadius:12,padding:"16px 20px"}}>
            <p style={{fontSize:11,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.infoPrimary,marginBottom:8}}>Token d'accès poseur</p>
            <p style={{fontFamily:"monospace",fontSize:18,fontWeight:700,color:T.ink,letterSpacing:".1em"}}>{archive.accesPosteur.token}</p>
            <p style={{fontSize:12,color:T.infoPrimary,marginTop:6}}>Ce token génère un lien sécurisé vers le mini-dashboard poseur (accès lecture seule).</p>
          </div>
          <IBox label="Équipe assignée">{archive.accesPosteur.equipe}</IBox>
          <IBox label="Notes poseur">{archive.accesPosteur.notes}</IBox>
          <div style={{background:T.surfaceAlt,borderRadius:10,padding:"14px 16px",border:`1px solid ${T.border}`}}>
            <p style={{fontSize:11,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint,marginBottom:8}}>PDF fiche chantier poseur</p>
            <p style={{fontSize:12,color:T.inkMuted,marginBottom:10}}>Ce document PDF contiendra : adresse, plan d'accès, descriptif technique, contacts urgence, photos clés. Disponible en version hébergée.</p>
            <button style={{background:T.ink,color:T.goldLight,border:"none",borderRadius:8,padding:"8px 18px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:600}}>
              ⬇ Prévisualiser fiche poseur (démo)
            </button>
          </div>
        </div>
      )}

      {tab==="sav" && archive.sav && (
        <div>
          <div style={{background:T.dangerBg,border:`1px solid ${T.danger}`,borderRadius:12,padding:"16px 20px",marginBottom:14}}>
            <p style={{fontSize:13,fontWeight:700,color:T.danger}}>⚠ Dossier SAV actif sur ce projet archivé</p>
          </div>
          <IBox label="Description du SAV" span><span style={{color:T.ink,lineHeight:1.6,display:"block"}}>{archive.notesSav}</span></IBox>
        </div>
      )}
    </Modal>
  );
}

function DevisModal({devis, clients, onClose, onSave}) {
  const isNew = !devis;
  const [form, setForm] = useState(devis ? {...devis, lignes:[...devis.lignes.map(l=>({...l}))]} : {
    numero:_nextDevisNum(), client:1, statut:"Brouillon",
    dateCreation:new Date().toISOString().slice(0,10),
    dateValidite:new Date(Date.now()+30*86400000).toISOString().slice(0,10),
    objet:"", notes:"", lignes:[emptyLigne()],
  });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const setLigne = (id,k,v) => setForm(f=>({...f, lignes:f.lignes.map(l=>l.id===id?{...l,[k]:k==="qte"||k==="prixUnit"?Number(v)||0:v}:l)}));
  const addLigne    = () => setForm(f=>({...f, lignes:[...f.lignes, emptyLigne()]}));
  const removeLigne = (id) => setForm(f=>({...f, lignes:f.lignes.filter(l=>l.id!==id)}));

  const ht  = calcHT(form.lignes);
  const tva = calcTVA(form.lignes);
  const ttc = calcTTC(form.lignes);
  const client = clients.find(c=>c.id===Number(form.client));

  const fs = {fontSize:12,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:7,padding:"6px 10px",background:T.surfaceAlt,color:T.ink};
  const ls = {fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:4,display:"block"};

  return (
    <Modal onClose={onClose} wide>
      <MHead title={isNew?"Nouveau devis":devis.numero} subtitle={isNew?"Créer un devis":"Modifier le devis"} onClose={onClose}
        accent={<StatutBadge statut={form.statut}/>}/>

      {/* En-tête devis */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:10,marginBottom:18}}>
        <div><label style={ls}>N° Devis</label><input style={{...fs,width:"100%",fontFamily:"monospace",fontWeight:700}} value={form.numero} onChange={e=>set("numero",e.target.value)}/></div>
        <div><label style={ls}>Client</label>
          <select style={{...fs,width:"100%"}} value={form.client} onChange={e=>set("client",Number(e.target.value))}>
            {clients.map(c=><option key={c.id} value={c.id}>{c.nom}</option>)}
          </select>
        </div>
        <div><label style={ls}>Date d'émission</label><input type="date" style={{...fs,width:"100%"}} value={form.dateCreation} onChange={e=>set("dateCreation",e.target.value)}/></div>
        <div><label style={ls}>Validité jusqu'au</label><input type="date" style={{...fs,width:"100%"}} value={form.dateValidite} onChange={e=>set("dateValidite",e.target.value)}/></div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:10,marginBottom:18}}>
        <div><label style={ls}>Objet du devis</label><input style={{...fs,width:"100%",fontWeight:600,fontSize:13}} value={form.objet} onChange={e=>set("objet",e.target.value)} placeholder="Ex: Extension columbarium — dossier complet"/></div>
        <div><label style={ls}>Statut</label>
          <select style={{...fs,width:"100%"}} value={form.statut} onChange={e=>set("statut",e.target.value)}>
            {DEVIS_STATUTS.map(s=><option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Lignes de prestation */}
      <div style={{marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <p style={{fontSize:11,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint}}>Lignes de prestation</p>
          <button onClick={addLigne} style={{background:T.goldLight,border:`1px solid ${T.gold}`,borderRadius:7,padding:"4px 12px",cursor:"pointer",fontSize:12,color:T.goldDark,fontFamily:"Syne,sans-serif",fontWeight:700}}>✚ Ajouter une ligne</button>
        </div>

        {/* Header colonnes */}
        <div style={{display:"grid",gridTemplateColumns:"3fr 60px 90px 90px 60px 90px 30px",gap:6,marginBottom:6,padding:"0 4px"}}>
          {["Désignation","Qté","Unité","Prix unit. HT","TVA %","Total HT",""].map(h=>(
            <span key={h} style={{fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint}}>{h}</span>
          ))}
        </div>

        {form.lignes.map((l,i)=>(
          <div key={l.id} style={{display:"grid",gridTemplateColumns:"3fr 60px 90px 90px 60px 90px 30px",gap:6,marginBottom:6,alignItems:"center",padding:"8px",background:i%2===0?T.surfaceAlt:"transparent",borderRadius:8}}>
            <input style={{...fs,width:"100%"}} value={l.desc} onChange={e=>setLigne(l.id,"desc",e.target.value)} placeholder="Description de la prestation"/>
            <input type="number" style={{...fs,width:"100%",textAlign:"center"}} value={l.qte} min={0} onChange={e=>setLigne(l.id,"qte",e.target.value)}/>
            <select style={{...fs,width:"100%"}} value={l.unite} onChange={e=>setLigne(l.id,"unite",e.target.value)}>
              {["heure","forfait","case","m²","panneau","figurine","pièce","kg","m"].map(u=><option key={u}>{u}</option>)}
            </select>
            <input type="number" style={{...fs,width:"100%",textAlign:"right"}} value={l.prixUnit} min={0} onChange={e=>setLigne(l.id,"prixUnit",e.target.value)}/>
            <select style={{...fs,width:"100%"}} value={l.tva} onChange={e=>setLigne(l.id,"tva",Number(e.target.value))}>
              {[0,5.5,10,20].map(t=><option key={t} value={t}>{t}%</option>)}
            </select>
            <span style={{fontSize:13,fontWeight:700,color:T.gold,textAlign:"right"}}>{calcLigne(l).toLocaleString("fr-FR")} €</span>
            <button onClick={()=>removeLigne(l.id)} style={{background:"none",border:"none",color:T.danger,cursor:"pointer",fontSize:16,padding:0}} title="Supprimer">&times;</button>
          </div>
        ))}

        {/* Services rapides */}
        <div style={{marginTop:10,padding:"10px 12px",background:T.infoLight,borderRadius:8,border:`1px solid ${T.border}`}}>
          <p style={{fontSize:10,fontWeight:700,color:T.infoPrimary,marginBottom:6,letterSpacing:".06em",textTransform:"uppercase"}}>⚡ Ajouter depuis la grille tarifaire</p>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {services.map(s=>(
              <button key={s.id} onClick={()=>setForm(f=>({...f, lignes:[...f.lignes, {id:Date.now()+Math.random(),desc:s.nom,qte:1,unite:s.unite,prixUnit:s.tarif,tva:20}]}))}
                style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:6,padding:"4px 10px",cursor:"pointer",fontSize:11,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>
                + {s.nom} <span style={{color:T.gold,fontWeight:700}}>{s.tarif}€/{s.unite}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Totaux */}
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:16}}>
        <div style={{width:280,background:T.surfaceAlt,borderRadius:10,padding:"14px 16px"}}>
          {[["Total HT",`${ht.toLocaleString("fr-FR")} €`],["TVA",`${tva.toLocaleString("fr-FR",{maximumFractionDigits:2})} €`]].map(([l,v])=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",fontSize:13,borderBottom:`1px solid ${T.border}`}}>
              <span style={{color:T.inkMuted}}>{l}</span><span style={{fontWeight:600}}>{v}</span>
            </div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0 0",fontFamily:"'Playfair Display',serif",fontSize:20,color:T.gold}}>
            <span>Total TTC</span><span>{ttc.toLocaleString("fr-FR",{maximumFractionDigits:2})} €</span>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div style={{marginBottom:18}}>
        <label style={ls}>Conditions & Notes</label>
        <textarea style={{...fs,width:"100%",resize:"vertical",minHeight:60,lineHeight:1.6}} value={form.notes} onChange={e=>set("notes",e.target.value)} placeholder="Conditions de paiement, délais, acompte..."/>
      </div>

      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",paddingTop:16,borderTop:`1px solid ${T.border}`}}>
        <button onClick={()=>genererDevisPDF(form,client)}
          style={{display:"flex",alignItems:"center",gap:7,background:T.ink,color:T.goldLight,border:"none",borderRadius:8,padding:"9px 18px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:600}}>
          ⬇ Exporter PDF
        </button>
        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"9px 20px",cursor:"pointer",fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>Annuler</button>
          <button onClick={()=>{onSave(form);onClose();}} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 24px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>
            {isNew?"✚ Créer le devis":"✓ Enregistrer"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Page Devis ──

function ProfilModal({user, profile, onClose, supabaseClient}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [form, setForm] = React.useState({
    nom:       profile?.nom       || "",
    prenom:    profile?.prenom    || "",
    tel:       profile?.tel       || "",
    email:     user?.email        || "",
    siren:     profile?.siren     || "",
    siret:     profile?.siret     || "",
    adresse:   profile?.adresse   || "",
    tva:       profile?.tva       || "",
    specialites: (profile?.specialites||[]).join(", "),
    notes:     profile?.notes     || "",
  });
  const [saving, setSaving] = React.useState(false);
  const [saved,  setSaved]  = React.useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const updates = {
        nom:       form.nom,
        tel:       form.tel,
        siren:     form.siren,
        siret:     form.siret,
        adresse:   form.adresse,
        tva:       form.tva,
        notes:     form.notes,
        specialites: form.specialites ? form.specialites.split(",").map(s=>s.trim()).filter(Boolean) : [],
      };
      if (supabaseClient) await supabaseClient.from("profiles").update(updates).eq("id", user.id);
      setSaved(true);
      setTimeout(()=>setSaved(false), 2000);
    } catch(e) { console.error(e); }
    setSaving(false);
  };

  const isAdmin  = profile?.role === "admin";
  const isPoseur = profile?.role === "poseur";

  const roleLabel = {admin:"Admin",poseur:"Poseur",invite:"Invité",commercial:"Commercial",test:"Test (lecture)"}[profile?.role||""] || profile?.role;
  const roleColor = {admin:T.gold,poseur:T.btpPrimary,invite:T.infoPrimary,commercial:T.print3dPrimary}[profile?.role||""] || T.inkFaint;

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(30,26,23,.7)",zIndex:600,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:T.surface,borderRadius:16,width:"100%",maxWidth:540,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 24px 64px rgba(0,0,0,.4)"}}>
        {/* Header */}
        <div style={{background:T.ink,borderRadius:"16px 16px 0 0",padding:"20px 24px",display:"flex",alignItems:"center",gap:14}}>
          <div style={{width:44,height:44,borderRadius:"50%",background:profile?.role==="poseur"?T.btpPrimary:profile?.role==="test"?"#4A8A5A":T.gold,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:700,color:"#fff",fontFamily:"Syne,sans-serif",flexShrink:0}}>
            {profile?.role==="poseur"?"P":profile?.role==="test"?"T":(profile?.nom||user?.email||"?")[0].toUpperCase()}
          </div>
          <div style={{flex:1}}>
            <p style={{fontSize:15,fontWeight:700,color:"#fff",fontFamily:"Syne,sans-serif"}}>{profile?.nom||user?.email}</p>
            <span style={{fontSize:11,fontWeight:700,background:`${roleColor}22`,color:roleColor,borderRadius:5,padding:"2px 9px",fontFamily:"Syne,sans-serif"}}>{roleLabel}</span>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.1)",border:"none",borderRadius:8,width:32,height:32,cursor:"pointer",color:"#fff",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
        </div>

        <div style={{padding:"24px"}}>
          {/* Infos personnelles */}
          <p style={{fontSize:10,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".1em",marginBottom:14,fontFamily:"Syne,sans-serif"}}>Informations personnelles</p>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:12,marginBottom:20}}>
            <div>
              <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>Nom</label>
              <input value={form["nom"]||""} onChange={e=>setForm(f=>({...f,"nom":e.target.value}))} placeholder="Dupont"
                style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
            </div>
            <div>
              <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>Téléphone</label>
              <input value={form["tel"]||""} onChange={e=>setForm(f=>({...f,"tel":e.target.value}))} placeholder="06 00 00 00 00"
                style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
            </div>
            <div style={{gridColumn:"span 2"}}>
              <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>Email</label>
              <input value={form.email} disabled
                style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.inkFaint,outline:"none",cursor:"not-allowed"}}/>
              <p style={{fontSize:10,color:T.inkFaint,marginTop:3}}>L'email ne peut pas être modifié ici.</p>
            </div>
          </div>

          {/* Infos pro — pour tous */}
          <p style={{fontSize:10,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".1em",marginBottom:14,fontFamily:"Syne,sans-serif"}}>Informations professionnelles</p>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:12,marginBottom:20}}>
            <div>
              <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>SIREN</label>
              <input value={form["siren"]||""} onChange={e=>setForm(f=>({...f,"siren":e.target.value}))} placeholder="000 000 000"
                style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
            </div>
            <div>
              <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>SIRET</label>
              <input value={form["siret"]||""} onChange={e=>setForm(f=>({...f,"siret":e.target.value}))} placeholder="000 000 000 00000"
                style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
            </div>
            <div>
              <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>N° TVA</label>
              <input value={form["tva"]||""} onChange={e=>setForm(f=>({...f,"tva":e.target.value}))} placeholder="FR00 000 000 000"
                style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
            </div>
            <div>
              <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>Adresse</label>
              <input value={form["adresse"]||""} onChange={e=>setForm(f=>({...f,"adresse":e.target.value}))} placeholder="12 rue des Lilas, 57000 Metz"
                style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
            </div>
          </div>

          {/* Infos poseur */}
          {isPoseur && (
            <>
              <p style={{fontSize:10,fontWeight:700,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".1em",marginBottom:14,fontFamily:"Syne,sans-serif"}}>Informations poseur</p>
              <div style={{display:"grid",gridTemplateColumns:"1fr",gap:12,marginBottom:20}}>
                <div>
                  <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>Spécialités (séparées par des virgules)</label>
                  <input value={form.specialites} onChange={e=>setForm(f=>({...f,specialites:e.target.value}))} placeholder="Pose columbarium, Terrassement, Maçonnerie..."
                    style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none"}}/>
                </div>
                <div>
                  <label style={{fontSize:10,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".08em"}}>Notes / Informations complémentaires</label>
                  <textarea value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} rows={3}
                    style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none",resize:"vertical"}}/>
                </div>
              </div>
              {profile?.token_poseur && (
                <div style={{background:T.btpLight,borderRadius:8,padding:"10px 14px",marginBottom:20,border:`1px solid ${T.btpPrimary}22`}}>
                  <p style={{fontSize:10,fontWeight:700,color:T.btpPrimary,textTransform:"uppercase",letterSpacing:".08em",marginBottom:4}}>Token d'accès poseur</p>
                  <p style={{fontSize:14,fontWeight:700,color:T.btpPrimary,fontFamily:"Syne,sans-serif",letterSpacing:".1em"}}>{profile.token_poseur}</p>
                </div>
              )}
            </>
          )}

          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={onClose} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"9px 18px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",color:T.inkMuted}}>Annuler</button>
            <button onClick={save} disabled={saving}
              style={{background:saved?T.ok:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 22px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              {saved?"✓ Enregistré !":saving?"Enregistrement…":"Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PAGE STOCKS GLOBAUX ──────────────────────────────────────────────────────

export { CreateProjetModal, ProjetModal, ClientModal, EquipeModal, ClientFormModal, AOModal, AOCreateModal, ArchiveModal, DevisModal, ProfilModal };

