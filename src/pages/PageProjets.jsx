import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { POLES, CLIENT_TYPES, initClients, initCommandes3d } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, STATUTS_3D } from "../utils.jsx";
import { Card, ScrollTable, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar } from "../components/UI.jsx";
import AppelsOffres from "./AppelsOffres.jsx";

function TableauxProjets({projets, setProjets, commandes3d, setCommandes3d, onOpenProjet, onOpenClient, onArchiver, onCreateProjet, onSaveStatut, onSaveAvancement}) {
  const isMobile = useMobile();
  const [filterPole, setFP] = useState("tous");
  const [filterStruct, setFS] = useState("tous");
  const [filterStatut, setFSt] = useState("actifs");
  const [search, setSearch] = useState("");

  // BTP+Info projets
  const filteredMain = projets.filter(p =>
    p.pole !== "print3d" &&
    (filterPole==="tous" || p.pole===filterPole) &&
    (filterStruct==="tous" || p.structure===filterStruct) &&
    (filterStatut==="actifs" ? p.statut!=="Terminé" : filterStatut==="termine" ? p.statut==="Terminé" : true) &&
    (!search || p.nom.toLowerCase().includes(search.toLowerCase()) || getClient(p.client)?.nom.toLowerCase().includes(search.toLowerCase()))
  );
  const {sorted:sortedM, sortKey:sm, sortDir:sdm, toggle:tm} = useSorted(filteredMain,"date");

  // 3D commandes
  const {sorted:sorted3, sortKey:s3, sortDir:sd3, toggle:t3} = useSorted(commandes3d,"date");

  const STATUTS_MAIN = ["À faire","Planifié","En cours","Terminé"];
  const STATUTS_3D   = ["Devis envoyé","En production","En attente paiement","Livré"];
  const [tabProjet, setTabProjet] = React.useState("projets");
  const TabBtnP = ({id,label}) => (
    <button onClick={()=>setTabProjet(id)} style={{background:"none",border:"none",cursor:"pointer",padding:"9px 18px",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:tabProjet===id?700:400,color:tabProjet===id?T.gold:T.inkMuted,borderBottom:tabProjet===id?`2px solid ${T.gold}`:"2px solid transparent",marginBottom:-1}}>
      {label}
    </button>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",gap:22}}>
      {/* Onglets */}
      <div style={{borderBottom:`1px solid ${T.border}`,display:"flex",gap:2}}>
        <TabBtnP id="projets" label="📁 Projets directs"/>
        <TabBtnP id="ao"      label="🎯 Appels d'offres"/>
      </div>
      {tabProjet==="ao" && <AppelsOffres/>}
      {tabProjet==="projets" && <>
      {/* Projets BTP + Info */}
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:10}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <Stitle style={{marginBottom:0}}>Projets — BTP & Infographie</Stitle>
            <span style={{fontSize:11,color:T.inkFaint,background:T.surfaceAlt,borderRadius:5,padding:"2px 8px"}}>{filteredMain.length} projet{filteredMain.length!==1?"s":""}</span>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
            {/* Barre de recherche */}
            <div style={{position:"relative",display:"flex",alignItems:"center"}}>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke={T.inkFaint} strokeWidth="1.6" style={{position:"absolute",left:9,pointerEvents:"none"}}>
                <circle cx="6.5" cy="6.5" r="4.5"/><line x1="10" y1="10" x2="14" y2="14"/>
              </svg>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un projet…"
                style={{paddingLeft:28,fontSize:12,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,padding:"6px 10px 6px 28px",background:T.surfaceAlt,color:T.ink,width:180}}/>
              {search && <button onClick={()=>setSearch("")} style={{position:"absolute",right:6,background:"none",border:"none",color:T.inkFaint,cursor:"pointer",fontSize:14,lineHeight:1}}>×</button>}
            </div>
            <select className="sel" value={filterStatut} onChange={e=>setFSt(e.target.value)}>
              <option value="actifs">Actifs</option>
              <option value="tous">Tous</option>
              <option value="termine">Terminés</option>
            </select>
            <select className="sel" value={filterPole} onChange={e=>setFP(e.target.value)}>
              <option value="tous">Tous les pôles</option>
              <option value="info">Infographie</option>
              <option value="btp">BTP</option>
            </select>
            <select className="sel" value={filterStruct} onChange={e=>setFS(e.target.value)}>
              <option value="tous">Toutes structures</option>
              <option value="sasu">SASU</option>
              <option value="btp">BTP Associé</option>
            </select>
            <button onClick={onCreateProjet}
              style={{display:"flex",alignItems:"center",gap:5,background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor"><path d="M6 1v10M1 6h10"/></svg>
              Nouveau projet
            </button>
          </div>
        </div>
        {isMobile ? (
          <div>
            {sortedM.map(p=>{
              const cl = getClient(p.client);
              const jours = p.date ? Math.ceil((new Date(p.date)-new Date())/86400000) : null;
              return (
                <div key={p.id} style={{background:T.surface,border:"1px solid "+T.border,borderRadius:12,padding:"14px 16px",marginBottom:10,cursor:"pointer"}} onClick={()=>onOpenProjet(p)}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                    <div style={{flex:1,paddingRight:8}}>
                      <p style={{fontWeight:700,fontSize:14,color:T.ink,marginBottom:2}}>{p.nom}</p>
                      <p style={{fontSize:12,color:T.inkMuted}}>{cl?.nom||"—"}</p>
                    </div>
                    <PoleBadge pole={p.pole}/>
                  </div>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",marginBottom:8}}>
                    <select value={p.statut} onClick={e=>e.stopPropagation()} onChange={e=>{const v=e.target.value;setProjets(ps=>ps.map(x=>x.id===p.id?{...x,statut:v}:x));if(onSaveStatut)onSaveStatut(p.id,v);}} className="sel">
                      {["À faire","Planifié","En cours","Terminé"].map(s=><option key={s}>{s}</option>)}
                    </select>
                    {p.date&&<span style={{fontSize:11,color:jours&&jours<=7?T.danger:T.inkFaint}}>📅 {p.date}{jours!==null?" (J-"+Math.max(0,jours)+")":""}</span>}
                    {p.montant>0&&<span style={{fontSize:12,fontWeight:700,color:T.gold}}>{p.montant.toLocaleString("fr-FR")}€</span>}
                  </div>
                  <div style={{height:4,background:T.border,borderRadius:2,overflow:"hidden"}}>
                    <div style={{height:"100%",width:(p.avancement||0)+"%",background:p.avancement===100?T.ok:T.gold,borderRadius:2}}/>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:600}}>
          <thead><tr>
            {[["pole","Pôle"],["nom","Projet"],["client","Client"],["statut","Statut"],["dateConfirmee","✓"],["datedemande","Demande"],["date","Échéance"],["montant","Montant"],["heuresSaisies","Heures"],["avancement","Avanc. %"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sm} sortDir={sdm} toggle={tm}/>
            ))}
            <th className="th" style={{width:60}}></th>
          </tr></thead>
          <tbody>
            {sortedM.map(p=>{
              const cl = getClient(p.client);
              const renta = p.heuresSaisies>0 ? Math.round(p.montant/p.heuresSaisies) : null;
              return (
                <tr key={p.id} className="rh">
                  <td className="td"><PoleBadge pole={p.pole}/></td>
                  <td className="td"><button className="lbtn" onClick={()=>onOpenProjet(p)} style={{color:T.gold,fontWeight:700}}>{p.nom}</button></td>
                  <td className="td"><button className="lbtn" onClick={()=>onOpenClient(p.client)} style={{color:T.inkMuted,textDecoration:"underline"}}>{cl?.nom}</button></td>
                  <td className="td">
                    <select className="sel" value={p.statut} onChange={e=>setProjets(ps=>ps.map(x=>x.id===p.id?{...x,statut:e.target.value}:x))}>
                      {STATUTS_MAIN.map(s=><option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="td" style={{textAlign:"center"}}>
                    <input type="checkbox" checked={p.dateConfirmee} onChange={e=>setProjets(ps=>ps.map(x=>x.id===p.id?{...x,dateConfirmee:e.target.checked}:x))}
                      style={{cursor:"pointer",accentColor:T.gold,width:15,height:15}}/>
                  </td>
                  <td className="td" style={{color:T.inkFaint,fontSize:12}}>{fmtDate(p.datedemande)}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{fmtDate(p.date)}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(p.montant)}</td>
                  <td className="td">
                    <span style={{fontSize:12}}>{p.heuresSaisies}h/{p.heures}h</span>
                    {renta && <span style={{fontSize:10,color:T.ok,marginLeft:3}}>{`(${renta}€/h)`}</span>}
                  </td>
                  {/* Avancement inline — input numérique + mini barre */}
                  <td className="td" style={{minWidth:120}}>
                    <div style={{display:"flex",gap:5,alignItems:"center"}}>
                      <input
                        type="number" min={0} max={100}
                        value={p.avancement}
                        onChange={e=>setProjets(ps=>ps.map(x=>x.id===p.id?{...x,avancement:Math.min(100,Math.max(0,Number(e.target.value)))}:x))}
                        style={{width:42,fontSize:12,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 5px",background:T.surfaceAlt,color:T.ink,textAlign:"center"}}
                      />
                      <span style={{fontSize:11,color:T.inkFaint}}>%</span>
                      <div style={{flex:1,height:5,background:T.border,borderRadius:3,overflow:"hidden",minWidth:30}}>
                        <div style={{height:"100%",width:`${p.avancement}%`,background:p.avancement===100?T.ok:T.gold,borderRadius:3,transition:"width .2s"}}/>
                      </div>
                    </div>
                  </td>
                  {/* Bouton archiver si terminé */}
                  <td className="td">
                    {p.statut==="Terminé" && (
                      <button
                        onClick={()=>onArchiver(p)}
                        title="Archiver ce projet"
                        style={{background:T.okBg,border:`1px solid ${T.ok}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.ok,cursor:"pointer",fontFamily:"Syne,sans-serif",fontWeight:700,whiteSpace:"nowrap"}}>
                        ↓ Archiver
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        )}
      </Card>

      {/* Ventes matériel & Locations engins */}
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <Stitle style={{marginBottom:0}}>Ventes matériel & Locations engins</Stitle>
          </div>
          <button onClick={()=>{
            const id="VTE-"+new Date().getFullYear()+"-"+String(commandes3d.length+7).padStart(3,"0");
            setCommandes3d(cs=>[{id,client:1,statut:"Devis envoyé",datedemande:new Date().toISOString().slice(0,10),date:"",montant:0,benefice:0,ville:"",desc:"",service:"Vente matériaux"},  ...cs]);
          }} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
            ✚ Nouvelle vente / location
          </button>
        </div>
        <table style={{minWidth:700,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["id","Référence"],["client","Client"],["service","Type"],["statut","Statut"],["datedemande","Date"],["desc","Désignation"],["montant","Montant HT"],["benefice","Marge"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={s3} sortDir={sd3} toggle={t3}/>
            ))}
          </tr></thead>
          <tbody>
            {sorted3.map(c=>{
              const cl = getClient(c.client);
              const STATUTS_VTE = ["Devis envoyé","Confirmé","En préparation","Livré / Rendu","En attente paiement","Payé","Annulé"];
              return (
                <tr key={c.id} className="rh">
                  <td className="td" style={{fontFamily:"monospace",fontSize:11,fontWeight:700,color:T.gold}}>{c.id}</td>
                  <td className="td"><button className="lbtn" onClick={()=>onOpenClient(c.client)} style={{color:T.inkMuted,textDecoration:"underline",fontSize:12}}>{cl?.nom||"—"}</button></td>
                  <td className="td">
                    <span className="pill" style={{background:c.service==="Location engins"?T.btpLight||"#D4E4F7":T.surfaceAlt, color:c.service==="Location engins"?T.gold:T.inkMuted, fontSize:10}}>
                      {c.service==="Location engins"?"🚜 Location":"📦 Vente"}
                    </span>
                  </td>
                  <td className="td">
                    <select className="sel" value={c.statut} onChange={e=>setCommandes3d(cs=>cs.map(x=>x.id===c.id?{...x,statut:e.target.value}:x))}>
                      {STATUTS_VTE.map(s=><option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="td" style={{color:T.inkFaint,fontSize:11}}>{fmtDate(c.datedemande)}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12,maxWidth:220}}>{c.desc}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(c.montant)}</td>
                  <td className="td" style={{fontWeight:700,color:c.benefice>0?T.ok:T.inkFaint}}>{c.benefice>0?fmt(c.benefice):"—"}</td>
                </tr>
              );
            })}
            {sorted3.length===0&&<tr><td colSpan={8} style={{textAlign:"center",padding:"24px",color:T.inkFaint,fontSize:13}}>Aucune vente ou location enregistrée.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>}
    </div>
  );
}

export default TableauxProjets;
