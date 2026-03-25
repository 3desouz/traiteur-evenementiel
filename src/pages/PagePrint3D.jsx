import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { T, ThemeCtx } from "../theme.js";
import { supabase, POLES, CLIENT_TYPES, initClients, initStocks, services, initEquipes, chantiersMap, initFluxInterpoles } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, niveauStock, STATUTS_3D, MAINTENANCE_RESINE, MAINTENANCE_FDM, MACHINES, genererFicheChantier, genererEmailPoseur, initPoseurs } from "../utils.jsx";
import { Card, ScrollTable, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, Modal, MHead, IBox, KpiCard } from "../components/UI.jsx";

function Print3DPage({commandes3d, setCommandes3d, onOpenClient}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [tab, setTab] = useState("commandes");

  const [machines, setMachines] = useState(MACHINES.map(m=>({...m, maintenance:{...m.maintenance}})));

  const getAlertesMaintenance = (machine) => {
    const seuils = machine.type==="Résine MSLA" ? MAINTENANCE_RESINE : MAINTENANCE_FDM;
    const alertes = [];
    seuils.forEach(s=>{
      const dernier = machine.maintenance?.[s.id] || 0;
      if (s.seuilH && (machine.hTotal - dernier) >= s.seuilH * 0.9) {
        const reste = s.seuilH - (machine.hTotal - dernier);
        alertes.push({
          ...s, reste,
          urgence: reste <= 0 ? "critique" : reste <= s.seuilH * 0.1 ? "urgent" : "bientot"
        });
      }
      if (s.seuilL && machine.litresTotal && (machine.litresTotal - (machine.maintenance?.[s.id+"_l"]||0)) >= s.seuilL * 0.9) {
        const reste = s.seuilL - (machine.litresTotal - (machine.maintenance?.[s.id+"_l"]||0));
        alertes.push({...s, reste, urgence: reste <= 0 ? "critique" : "bientot"});
      }
    });
    return alertes;
  };

  const marquerFait = (machineId, maintenanceId) => {
    setMachines(ms=>ms.map(m=>m.id===machineId?{...m, maintenance:{...m.maintenance,[maintenanceId]:m.hTotal}}:m));
  };

  const TabBtn = ({id, label, badge}) => (
    <button onClick={()=>setTab(id)} style={{
      background:"none", border:"none", cursor:"pointer", padding:"9px 18px",
      fontSize:13, fontFamily:"Syne,sans-serif", fontWeight:tab===id?700:400,
      color:tab===id?T.print3dPrimary:T.inkMuted,
      borderBottom:tab===id?`2px solid ${T.print3dPrimary}`:"2px solid transparent", marginBottom:-1,
      display:"flex",alignItems:"center",gap:6,
    }}>
      {label}
      {badge>0&&<span style={{background:T.danger,color:"#fff",borderRadius:10,padding:"1px 7px",fontSize:10,fontWeight:700}}>{badge}</span>}
    </button>
  );

  const totalAlertes = machines.reduce((sum,m)=>sum+getAlertesMaintenance(m).filter(a=>a.urgence!=="bientot").length,0);

  // ── Stocks consommables 3D ──
  function Stocks3D() {
    const init3d = initStocks.filter(s=>["Résine","PLA"].includes(s.categorie));
    const [stocks, setStocks] = useState(init3d);
    const {sorted, sortKey, sortDir, toggle} = useSorted(stocks);
    return (
      <div style={{display:"flex",flexDirection:"column",gap:20}}>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":isTablet?"repeat(2,1fr)":"repeat(3,1fr)",gap:14}}>
          {stocks.map(s=>{
            const n = niveauStock(s);
            const pct = Math.min(100,Math.round(s.qty/s.seuil*50));
            return (
              <div key={s.id} style={{background:T.surface,border:`1px solid ${n==="critique"?T.danger:n==="bas"?T.warn:T.border}`,borderRadius:12,padding:"16px 18px",borderTop:`3px solid ${n==="critique"?T.danger:n==="bas"?T.warn:T.print3dPrimary}`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                  <div>
                    <p style={{fontWeight:700,fontSize:13,color:T.ink}}>{s.nom}</p>
                    <p style={{fontSize:11,color:T.inkMuted,marginTop:2}}>{s.categorie}</p>
                  </div>
                  <span className="pill" style={{background:n==="critique"?T.dangerBg:n==="bas"?T.warnBg:T.okBg,color:n==="critique"?T.danger:n==="bas"?T.warn:T.ok}}>{n}</span>
                </div>
                <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:8}}>
                  <input type="number" className="inp" value={s.qty} step="0.1" style={{width:60}}
                    onChange={e=>setStocks(ss=>ss.map(x=>x.id===s.id?{...x,qty:parseFloat(e.target.value)||0}:x))}/>
                  <span style={{fontSize:12,color:T.inkMuted}}>{s.unite}  seuil : {s.seuil}{s.unite}</span>
                </div>
                <div style={{height:6,background:T.border,borderRadius:3,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${pct}%`,background:n==="critique"?T.danger:n==="bas"?T.warn:T.print3dPrimary,borderRadius:3}}/>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:8}}>
                  <span style={{fontSize:11,color:T.inkFaint}}>Achat : {s.prixAchat}€/{s.unite}</span>
                  {s.prixVente>0 && <span style={{fontSize:11,color:T.ok,fontWeight:600}}>Vente : {s.prixVente}€/{s.uniteVente}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <Card>
          <Stitle>Tableau des consommables</Stitle>
          <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>
              {[["nom","Consommable"],["categorie","Type"],["qty","Stock actuel"],["seuil","Seuil alerte"],["prixAchat","Prix achat"]].map(([c,l])=>(
                <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
              ))}
              <th className="th">Niveau</th>
            </tr></thead>
            <tbody>
              {sorted.map(s=>{
                const n = niveauStock(s);
                return (
                  <tr key={s.id} className="rh">
                    <td className="td" style={{fontWeight:600}}>{s.nom}</td>
                    <td className="td"><span className="pill" style={{background:T.print3dLight,color:T.print3dPrimary}}>{s.categorie}</span></td>
                    <td className="td">
                      <div style={{display:"flex",gap:5,alignItems:"center"}}>
                        <input type="number" className="inp" value={s.qty} step="0.1" onChange={e=>setStocks(ss=>ss.map(x=>x.id===s.id?{...x,qty:parseFloat(e.target.value)||0}:x))}/>
                        <span style={{fontSize:11,color:T.inkFaint}}>{s.unite}</span>
                      </div>
                    </td>
                    <td className="td" style={{color:T.inkMuted,fontSize:12}}>{s.seuil} {s.unite}</td>
                    <td className="td" style={{color:T.inkMuted,fontSize:12}}>{s.prixAchat} €/{s.unite}</td>
                    <td className="td"><span className="pill" style={{background:n==="critique"?T.dangerBg:n==="bas"?T.warnBg:T.okBg,color:n==="critique"?T.danger:n==="bas"?T.warn:T.ok}}>{n.toUpperCase()}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  // ── Commandes content (ex Print3DPage body) ──
  function CommandesContent() {
    const [filterStatut, setFS] = useState("tous");
    const {sorted, sortKey, sortDir, toggle} = useSorted(commandes3d, "datedemande", "desc");
    const filtered = sorted.filter(c => filterStatut==="tous" || c.statut===filterStatut);
    const caTotal   = commandes3d.reduce((s,c)=>s+c.montant,0);
    const benTotal  = commandes3d.reduce((s,c)=>s+(c.benefice||0),0);
    const enProd    = commandes3d.filter(c=>c.statut==="En production").length;
    const caEnProd  = commandes3d.filter(c=>c.statut==="En production").reduce((s,c)=>s+c.montant,0);
    const livrees   = commandes3d.filter(c=>c.statut==="Livré").length;
    const tauxMarge = caTotal>0 ? Math.round((benTotal/caTotal)*100) : 0;
    const sources   = ["direct","etsy","shopify"].map(src=>({src,count:commandes3d.filter(c=>(c.source||"direct")===src).length,ca:commandes3d.filter(c=>(c.source||"direct")===src).reduce((s,c)=>s+c.montant,0)})).filter(s=>s.count>0);
    const STATUTS_3D = ["Devis envoyé","En production","En attente paiement","Livré","Annulé"];
    return (
      <div style={{display:"flex",flexDirection:"column",gap:20}}>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
          <KpiCard label="CA total Impression 3D" value={fmt(caTotal)} sub={`${commandes3d.length} commandes`} accent={T.print3dPrimary}/>
          <KpiCard label="Bénéfice estimé" value={fmt(benTotal)} sub={`Marge : ${tauxMarge}%`} accent={T.ok}/>
          <KpiCard label="En production" value={enProd} sub={`${fmt(caEnProd)} en cours`} accent={T.warn}/>
          <KpiCard label="Commandes livrées" value={livrees} sub="Toutes périodes" accent={T.infoPrimary}/>
        </div>
        <Card>
          <Stitle>Parc machines</Stitle>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":isTablet?"repeat(2,1fr)":"repeat(3,1fr)",gap:14}}>
            {MACHINES.map(m=>(
              <div key={m.id} style={{background:T.surfaceAlt,borderRadius:12,padding:"16px 18px",border:`1px solid ${m.status==="maintenance"?T.danger:T.border}`,borderTop:`3px solid ${m.status==="maintenance"?T.danger:T.print3dPrimary}`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                  <div>
                    <p style={{fontWeight:700,fontSize:14,color:T.ink}}>{m.nom}</p>
                    <p style={{fontSize:11,color:T.inkMuted,marginTop:2}}>{m.type}</p>
                  </div>
                  <span className="pill" style={{background:m.status==="active"?T.okBg:T.dangerBg,color:m.status==="active"?T.ok:T.danger}}>{m.status==="active"?"✓ Active":"⚠ Maint."}</span>
                </div>
                <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:8}}>
                  <div style={{background:T.surface,borderRadius:7,padding:"8px 10px"}}><p style={{fontSize:10,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".06em"}}>Total</p><p style={{fontSize:16,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{m.hTotal}h</p></div>
                  <div style={{background:T.surface,borderRadius:7,padding:"8px 10px"}}><p style={{fontSize:10,color:T.inkFaint,textTransform:"uppercase",letterSpacing:".06em"}}>Ce mois</p><p style={{fontSize:16,fontWeight:700,color:T.print3dPrimary,fontFamily:"'Playfair Display',serif"}}>{m.hMois}h</p></div>
                </div>
                {m.alertes.length>0 && m.alertes.map((a,i)=><div key={i} style={{marginTop:6,padding:"5px 9px",background:T.dangerBg,borderRadius:6,fontSize:11,color:T.danger,fontWeight:600}}>⚠ {a}</div>)}
              </div>
            ))}
          </div>
        </Card>
        {sources.length>0 && (
          <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
            {sources.map(s=>(
              <div key={s.src} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:"16px 18px"}}>
                <p style={{fontSize:10,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint,marginBottom:6}}>{s.src==="direct"?"Vente directe":s.src==="etsy"?"Etsy":"Shopify"}</p>
                <p style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:T.ink}}>{s.count} cmde{s.count>1?"s":""}</p>
                <p style={{fontSize:13,fontWeight:700,color:T.gold,marginTop:4}}>{fmt(s.ca)}</p>
              </div>
            ))}
            <div style={{background:T.surfaceAlt,border:`2px dashed ${T.border}`,borderRadius:12,padding:"16px 18px",display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",gap:6}}>
              <span style={{fontSize:20}}>🔗</span>
              <p style={{fontSize:12,color:T.inkMuted,textAlign:"center"}}>Sync Etsy / Shopify</p>
              <p style={{fontSize:10,color:T.inkFaint,textAlign:"center"}}>Version hébergée</p>
            </div>
          </div>
        )}
        <Card>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{display:"flex",gap:10,alignItems:"center"}}><Stitle style={{marginBottom:0}}>Commandes</Stitle><PoleBadge pole="print3d"/></div>
            <select className="sel" value={filterStatut} onChange={e=>setFS(e.target.value)}>
              <option value="tous">Tous les statuts</option>
              {STATUTS_3D.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
          <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>
              {[["id","N°"],["client","Client"],["statut","Statut"],["service","Service"],["datedemande","Demande"],["date","Échéance"],["montant","Montant HT"],["benefice","Bénéfice"]].map(([c,l])=>(
                <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
              ))}
            </tr></thead>
            <tbody>
              {filtered.map(c=>{
                const cl = getClient(c.client);
                const marge = c.montant>0?Math.round(((c.benefice||0)/c.montant)*100):0;
                return (
                  <tr key={c.id} className="rh">
                    <td className="td" style={{fontFamily:"monospace",fontSize:12,fontWeight:700,color:T.gold}}>{c.id}</td>
                    <td className="td"><button className="lbtn" onClick={()=>onOpenClient(c.client)} style={{color:T.inkMuted,textDecoration:"underline"}}>{cl?.nom}</button></td>
                    <td className="td"><select className="sel" value={c.statut} onChange={e=>setCommandes3d(cs=>cs.map(x=>x.id===c.id?{...x,statut:e.target.value}:x))}>{STATUTS_3D.map(s=><option key={s}>{s}</option>)}</select></td>
                    <td className="td" style={{fontSize:12,color:T.inkMuted}}>{c.service}</td>
                    <td className="td" style={{fontSize:12,color:T.inkFaint}}>{fmtDate(c.datedemande)}</td>
                    <td className="td" style={{fontSize:12,color:T.inkMuted}}>{fmtDate(c.date)}</td>
                    <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(c.montant)}</td>
                    <td className="td"><span style={{fontWeight:700,color:T.ok}}>{fmt(c.benefice||0)}</span><span style={{fontSize:10,color:T.inkFaint,marginLeft:4}}>({marge}%)</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <CommandesContent/>
    </div>
  );
}

export default Print3DPage;
