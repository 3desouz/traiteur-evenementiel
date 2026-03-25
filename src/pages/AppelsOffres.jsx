import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { initAO, POLES } from "../data.js";
import { fmt, fmtDate, useMobile, useTablet, useSorted, PIECES_DOSSIER, calcScore, STATUTS_AO } from "../utils.jsx";
import { Card, ScrollTable, MobileCard, McRow, Stitle, PoleBadge, StatutBadge, SortTh, KpiCard } from "../components/UI.jsx";
import { AOModal, AOCreateModal } from "../components/Modals.jsx";

function AppelsOffres() {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [aoList, setAOList]   = useState(initAO);
  const [modalAO, setModal]   = useState(null);    // AO en édition
  const [showCreate, setCreate] = useState(false);
  const [filterStatut, setFS] = useState("tous");

  const filtered = filterStatut==="tous" ? aoList : aoList.filter(a=>a.statut===filterStatut);
  const {sorted, sortKey, sortDir, toggle} = useSorted(filtered, "dateLimite");

  const saveAO    = (updated) => setAOList(list => list.map(a=>a.id===updated.id ? updated : a));
  const createAO  = (ao)      => setAOList(list => [...list, ao]);

  const today = new Date();
  const actifs  = aoList.filter(a=>["Veille","Analyse","En cours de réponse","Soumis"].includes(a.statut));
  const gagnes  = aoList.filter(a=>a.statut==="Gagné");
  const caActif = actifs.reduce((s,a)=>s+a.montantEstime,0);
  const caGagne = gagnes.reduce((s,a)=>s+a.montantEstime,0);
  const urgent  = actifs.filter(a=>{
    const j=Math.ceil((new Date(a.dateLimite)-today)/86400000); return j>=0&&j<=7;
  }).length;

  const scoreBar = (ao) => {
    const s = calcScore(ao);
    const color = s>=7?T.ok:s>=4?T.warn:T.danger;
    return (
      <div style={{display:"flex",gap:5,alignItems:"center"}}>
        <div style={{width:60,height:7,background:T.border,borderRadius:3,overflow:"hidden",flexShrink:0}}>
          <div style={{height:"100%",width:`${s*10}%`,background:color,borderRadius:3}}/>
        </div>
        <span style={{fontSize:11,fontWeight:700,color,minWidth:20}}>{s}/10</span>
      </div>
    );
  };

  const joursLabel = (dateLimite) => {
    const j = Math.ceil((new Date(dateLimite)-today)/86400000);
    if (j<0)  return <span style={{color:T.danger,fontWeight:700,fontSize:11}}>Dépassé</span>;
    if (j===0)return <span style={{color:T.danger,fontWeight:700,fontSize:11}}>Aujourd'hui</span>;
    const col = j<=7?T.danger:j<=14?T.warn:T.ok;
    return <span style={{fontWeight:700,fontSize:12,color:col}}>J-{j}</span>;
  };

  // Kanban statut counts
  const kanban = STATUTS_AO.slice(0,4).map(s=>({
    statut:s, count:aoList.filter(a=>a.statut===s).length,
    ca:aoList.filter(a=>a.statut===s).reduce((t,a)=>t+a.montantEstime,0),
  }));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>

      {/* Modals */}
      {modalAO   && <AOModal ao={modalAO} onClose={()=>setModal(null)} onSave={saveAO}/>}
      {showCreate && <AOCreateModal onClose={()=>setCreate(false)} onSave={createAO}/>}

      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <KpiCard label="AO actifs (pipeline)" value={actifs.length} sub={`Valeur estimée : ${fmt(caActif)}`} accent={T.infoPrimary}/>
        <KpiCard label="Montant pipeline actif" value={fmt(caActif)} sub={`${actifs.length} dossiers en cours`} accent={T.gold}/>
        <KpiCard label="Marchés gagnés" value={gagnes.length} sub={`CA attribué : ${fmt(caGagne)}`} accent={T.ok}/>
        <KpiCard label="Deadlines urgentes" value={urgent} sub="Date limite ≤ 7 jours" accent={urgent>0?T.danger:T.inkFaint}/>
      </div>

      {/* Kanban statuts */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:12}}>
        {kanban.map(k=>(
          <div key={k.statut} onClick={()=>setFS(filterStatut===k.statut?"tous":k.statut)}
            style={{background:filterStatut===k.statut?T.goldLight:T.surface,border:`1px solid ${filterStatut===k.statut?T.gold:T.border}`,borderRadius:12,padding:"14px 16px",cursor:"pointer",transition:"all .15s"}}>
            <StatutBadge statut={k.statut}/>
            <p style={{fontFamily:"'Playfair Display',serif",fontSize:26,color:T.ink,marginTop:8,lineHeight:1}}>{k.count}</p>
            <p style={{fontSize:11,color:T.inkMuted,marginTop:4}}>{fmt(k.ca)}</p>
          </div>
        ))}
      </div>

      {/* Tableau principal */}
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <Stitle style={{marginBottom:0}}>Appels d'Offres</Stitle>
            {filterStatut!=="tous" && (
              <button onClick={()=>setFS("tous")} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 10px",fontSize:11,cursor:"pointer",color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>
                ✕ {filterStatut}
              </button>
            )}
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <select className="sel" value={filterStatut} onChange={e=>setFS(e.target.value)}>
              <option value="tous">Tous les statuts</option>
              {STATUTS_AO.map(s=><option key={s}>{s}</option>)}
            </select>
            <button onClick={()=>setCreate(true)}
              style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"7px 16px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              ✚ Nouvel AO
            </button>
          </div>
        </div>

        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["titre","Intitulé"],["acheteur","Acheteur"],["source","Source"],["statut","Statut"],["score","Score"],["dateLimite","Deadline"],["montantEstime","Montant estimé"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
            ))}
            <th className="th" style={{width:50}}></th>
          </tr></thead>
          <tbody>
            {sorted.map(ao => {
              const score = calcScore(ao);
              const scoreColor = score>=7?T.ok:score>=4?T.warn:T.danger;
              const jours = Math.ceil((new Date(ao.dateLimite)-today)/86400000);
              const pctChecklist = Math.round(Object.values(ao.pieces).filter(Boolean).length/PIECES_DOSSIER.length*100);
              return (
                <tr key={ao.id} className="rh" style={{cursor:"pointer"}} onClick={()=>setModal(ao)}>
                  <td className="td" style={{maxWidth:280}}>
                    <p style={{fontWeight:700,fontSize:13,color:T.ink,lineHeight:1.4}}>{ao.titre}</p>
                    {ao.statut==="En cours de réponse" && (
                      <div style={{display:"flex",gap:5,alignItems:"center",marginTop:5}}>
                        <div style={{width:70,height:5,background:T.border,borderRadius:3,overflow:"hidden"}}>
                          <div style={{height:"100%",width:`${pctChecklist}%`,background:pctChecklist===100?T.ok:T.gold,borderRadius:3}}/>
                        </div>
                        <span style={{fontSize:10,color:T.inkFaint}}>{pctChecklist}% dossier</span>
                      </div>
                    )}
                  </td>
                  <td className="td" style={{fontSize:12}}>
                    <p style={{fontWeight:600}}>{ao.acheteur}</p>
                    <p style={{color:T.inkFaint,fontSize:11}}>{ao.ville}</p>
                  </td>
                  <td className="td"><span className="pill" style={{background:T.surfaceAlt,color:T.inkMuted}}>{ao.source}</span></td>
                  <td className="td">
                    <select className="sel" value={ao.statut} onClick={e=>e.stopPropagation()}
                      onChange={e=>{e.stopPropagation(); setAOList(list=>list.map(a=>a.id===ao.id?{...a,statut:e.target.value}:a));}}>
                      {STATUTS_AO.map(s=><option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="td">{scoreBar(ao)}</td>
                  <td className="td">{joursLabel(ao.dateLimite)}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(ao.montantEstime)}</td>
                  <td className="td"><span style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.inkMuted}}>Éditer →</span></td>
                </tr>
              );
            })}
          </tbody>
        
</table>
        {sorted.length===0 && (
          <div style={{textAlign:"center",padding:"40px 0",color:T.inkFaint}}>
            <p style={{fontSize:28,marginBottom:8}}>📋</p>
            <p style={{fontSize:14}}>Aucun AO pour ce filtre.</p>
            <button onClick={()=>setCreate(true)} style={{marginTop:12,background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"8px 20px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              ✚ Ajouter un AO
            </button>
          </div>
        )}
      </Card>

      {/* AO gagnés */}
      {gagnes.length>0 && (
        <Card>
          <Stitle>Marchés remportés 🏆</Stitle>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {gagnes.map(ao=>(
              <div key={ao.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",background:T.okBg,borderRadius:10,border:`1px solid ${T.ok}`,cursor:"pointer"}} onClick={()=>setModal(ao)}>
                <div>
                  <p style={{fontSize:13,fontWeight:700,color:T.ink}}>{ao.titre}</p>
                  <p style={{fontSize:11,color:T.inkMuted,marginTop:2}}>{ao.acheteur}  {ao.ville}</p>
                </div>
                <strong style={{color:T.ok,fontSize:16,fontFamily:"'Playfair Display',serif"}}>{fmt(ao.montantEstime)}</strong>
              </div>
            ))}
          </div>
        </Card>
      )}

    </div>
  );
}

export default AppelsOffres;
