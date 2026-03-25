import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { POLES, initArchives } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, DOC_TYPE_ICONS, PHOTO_TYPE_COLORS } from "../utils.jsx";
import { Card, ScrollTable, MobileCard, McRow, Stitle, PoleBadge, StatutBadge, SortTh, KpiCard } from "../components/UI.jsx";
import { ArchiveModal } from "../components/Modals.jsx";

function Archives({projets, archives, setArchives, commandes3d, setCommandes3d}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [modalArchive, setModal] = useState(null);
  const [filterPole, setFP]     = useState("tous");
  const [filterSav, setFSav]    = useState(false);
  const [tab, setTab]           = useState("projets");
  const {sorted, sortKey, sortDir, toggle} = useSorted(archives, "dateFin", "desc");

  const filtered = sorted.filter(a =>
    (filterPole==="tous" || a.pole===filterPole) &&
    (!filterSav || a.sav)
  );

  const caArchive = archives.reduce((s,a)=>s+a.montant,0);
  const hArchive  = archives.reduce((s,a)=>s+a.heuresSaisies,0);
  const rentaGlob = hArchive>0 ? Math.round(caArchive/hArchive) : 0;
  const savActifs = archives.filter(a=>a.sav).length;

  // Commandes 3D archivées = Livré ou Annulé
  const cmdsArchivees = (commandes3d||[]).filter(c=>c.statut==="Livré"||c.statut==="Annulé");

  const TabBtn = ({id,label,count}) => (
    <button onClick={()=>setTab(id)} style={{background:"none",border:"none",cursor:"pointer",padding:"9px 18px",
      fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:tab===id?700:400,
      color:tab===id?T.gold:T.inkMuted,
      borderBottom:tab===id?`2px solid ${T.gold}`:"2px solid transparent",marginBottom:-1,
      display:"flex",alignItems:"center",gap:6}}>
      {label}
      <span style={{background:tab===id?T.goldLight:T.surfaceAlt,color:tab===id?T.goldDark:T.inkFaint,borderRadius:10,padding:"1px 7px",fontSize:10,fontWeight:700}}>{count}</span>
    </button>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {modalArchive && <ArchiveModal archive={modalArchive} onClose={()=>setModal(null)}/>}

      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <KpiCard label="Projets archivés" value={archives.length} sub="Tous pôles confondus" accent={T.gold}/>
        <KpiCard label="CA archivé total" value={fmt(caArchive)} sub="Chiffre d'affaires réalisé" accent={T.ok}/>
        <KpiCard label="Rentabilité moyenne" value={`${rentaGlob} €/h`} sub={`${hArchive}h saisies au total`} accent={T.infoPrimary}/>
        <KpiCard label="Ventes & Locations" value={cmdsArchivees.length} sub="Ventes + locations clôturées" accent={T.print3dPrimary}/>
      </div>

      {/* Onglets */}
      <div style={{borderBottom:`1px solid ${T.border}`,display:"flex",gap:2}}>
        <TabBtn id="projets" label="◈ Projets & Chantiers" count={archives.length}/>
        <TabBtn id="print3d" label="◎ Ventes & Locations" count={cmdsArchivees.length}/>
      </div>

      {tab==="print3d" && (
        <Card>
          <Stitle>Commandes impression 3D archivées</Stitle>
          <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>
              {["ID","Client","Type","Statut","Date","Montant","Bénéfice"].map(h=><th key={h} className="th">{h}</th>)}
            </tr></thead>
            <tbody>
              {cmdsArchivees.map(c=>(
                <tr key={c.id} className="rh">
                  <td className="td" style={{fontFamily:"Syne,sans-serif",fontSize:11,color:T.inkFaint}}>{c.id}</td>
                  <td className="td" style={{fontSize:12,color:T.inkMuted}}>{c.client}</td>
                  <td className="td" style={{fontSize:12}}>{c.service||c.desc||"—"}</td>
                  <td className="td"><StatutBadge statut={c.statut}/></td>
                  <td className="td" style={{fontSize:12,color:T.inkMuted}}>{c.date||c.datedemande}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(c.montant)}</td>
                  <td className="td" style={{fontWeight:700,color:c.benefice>0?T.ok:T.inkFaint}}>{fmt(c.benefice||0)}</td>
                </tr>
              ))}
              {cmdsArchivees.length===0&&<tr><td colSpan={7} style={{textAlign:"center",padding:"24px",color:T.inkFaint,fontSize:13}}>Aucune commande archivée</td></tr>}
            </tbody>
          </table>
        </Card>
      )}

      {tab==="projets" && (<Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <Stitle style={{marginBottom:0}}>Projets archivés</Stitle>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <select className="sel" value={filterPole} onChange={e=>setFP(e.target.value)}>
              <option value="tous">Tous les pôles</option>
              <option value="btp">Gros Œuvre</option>
              <option value="info">Second Œuvre</option>
              <option value="print3d">Rénovation</option>
            </select>
            <button onClick={()=>setFSav(v=>!v)}
              style={{background:filterSav?T.dangerBg:T.surfaceAlt,border:`1px solid ${filterSav?T.danger:T.border}`,borderRadius:8,padding:"5px 12px",cursor:"pointer",fontSize:12,color:filterSav?T.danger:T.inkMuted,fontFamily:"Syne,sans-serif",fontWeight:filterSav?700:400}}>
              {filterSav?"⚠ SAV seulement":"Tous"}
            </button>
          </div>
        </div>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["pole","Pôle"],["nom","Projet"],["client","Client"],["dateFin","Clôturé le"],["montant","Montant"],["heuresSaisies","Heures"],["sav","SAV"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
            ))}
            <th className="th" style={{width:80}}></th>
          </tr></thead>
          <tbody>
            {filtered.map(a=>{
              const cl = getClient(a.client);
              const renta = a.heuresSaisies>0 ? Math.round(a.montant/a.heuresSaisies) : null;
              return (
                <tr key={a.id} className="rh" style={{cursor:"pointer"}} onClick={()=>setModal(a)}>
                  <td className="td"><PoleBadge pole={a.pole}/></td>
                  <td className="td">
                    <p style={{fontWeight:700,color:T.ink}}>{a.nom}</p>
                    <p style={{fontSize:11,color:T.inkFaint}}>{a.docs.length} doc  {a.photos.length} photo</p>
                  </td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{cl?.nom}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{fmtDate(a.dateFin)}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(a.montant)}</td>
                  <td className="td">
                    <span style={{fontSize:12}}>{a.heuresSaisies}h</span>
                    {renta && <span style={{fontSize:11,color:T.ok,marginLeft:5}}>{`(${renta}€/h)`}</span>}
                  </td>
                  <td className="td">
                    {a.sav ? <span className="pill" style={{background:T.dangerBg,color:T.danger}}>⚠ SAV</span>
                           : <span className="pill" style={{background:T.okBg,color:T.ok}}>✓ OK</span>}
                  </td>
                  <td className="td"><span style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.inkMuted}}>Ouvrir →</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>)}
    </div>
  );
}

export default Archives;
