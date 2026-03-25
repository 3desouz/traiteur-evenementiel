import React, { useState, useEffect, useMemo, useRef } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { T } from "../theme.js";
import { supabase, initFluxInterpoles, POLES } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, DEVIS_STATUTS, emptyLigne, initDevis, _nextDevisNum, calcLigne, calcHT, calcTVA, calcTTC, initModelsDevis, PAGES } from "../utils.jsx";
import { genererDevisPDF } from "../pdf-generators.jsx";
import { BoutonExportCSV, BoutonRapportMensuel, BoutonExportComptable } from "../components/BoutonExport.jsx";
import { Card, ScrollTable, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, KpiCard } from "../components/UI.jsx";
import { DevisModal } from "../components/Modals.jsx";

function FinancesTresorerie({factures, setFactures, onOpenClient, projets, commandes3d, clients, onSaveFactureStatut, archives}) {
  const isMobile = useMobile();
  const [tab, setTab] = useState("devis");

  const TabBtn = ({id, label}) => (
    <button onClick={()=>setTab(id)} style={{
      background:"none", border:"none", cursor:"pointer", padding:"9px 20px",
      fontSize:13, fontFamily:"Syne,sans-serif", fontWeight:tab===id?700:400,
      color:tab===id?T.gold:T.inkMuted,
      borderBottom:tab===id?`2px solid ${T.gold}`:"2px solid transparent", marginBottom:-1,
    }}>{label}</button>
  );

  // ── Finances content ──
  function FinancesContent() {
    const {sorted, sortKey, sortDir, toggle} = useSorted(factures,"echeance");
    const totalPaye    = factures.filter(f=>f.statut==="Payée").reduce((s,f)=>s+f.montant,0);
    const totalAttente = factures.filter(f=>f.statut==="En attente").reduce((s,f)=>s+f.montant,0);
    const totalRetard  = factures.filter(f=>f.statut==="En retard").reduce((s,f)=>s+f.montant,0);
    const totalFlux    = initFluxInterpoles.reduce((s,f)=>s+f.montant,0);
    return (
      <div style={{display:"flex",flexDirection:"column",gap:20}}>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
          <KpiCard label="Encaissé" value={fmt(totalPaye)} accent={T.ok}/>
          <KpiCard label="En attente" value={fmt(totalAttente)} accent={T.warn}/>
          <KpiCard label="En retard" value={fmt(totalRetard)} sub={`${factures.filter(f=>f.statut==="En retard").length} facture(s)`} accent={T.danger}/>
          <KpiCard label="Flux inter-pôles" value={fmt(totalFlux)} sub="BTP → SASU" accent={T.gold}/>
        </div>
        <Card>
          <Stitle>Toutes les factures</Stitle>
          {isMobile ? (
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {sorted.map(f=>(
                <div key={f.id} style={{background:T.surface,border:"1px solid "+(f.statut==="En retard"?T.danger:T.border),borderRadius:12,padding:"14px 16px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                    <div>
                      <p style={{fontFamily:"monospace",fontSize:11,color:T.inkFaint}}>{f.id}</p>
                      <p style={{fontWeight:700,fontSize:13,color:T.ink,marginTop:2}}>{f.desc||"—"}</p>
                    </div>
                    <p style={{fontSize:15,fontWeight:700,color:T.gold,flexShrink:0,marginLeft:8}}>{fmt(f.montant)}</p>
                  </div>
                  <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                    <PoleBadge pole={f.pole}/>
                    <span style={{fontSize:11,color:f.statut==="En retard"?T.danger:T.inkFaint}}>{fmtDate(f.echeance||f.dateEcheance)}</span>
                    <select className="sel" value={f.statut} onChange={e=>setFactures(fs=>fs.map(x=>x.id===f.id?{...x,statut:e.target.value}:x))}>
                      {["En attente","En retard","Payée"].map(s=><option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          ) : (
          <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>
              {[["id","Facture"],["client","Client"],["pole","Pôle"],["desc","Description"],["emise","Émise le"],["echeance","Échéance"],["montant","Montant"],["statut","Statut"]].map(([c,l])=>(
                <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
              ))}
            </tr></thead>
            <tbody>
              {sorted.map(f=>(
                <tr key={f.id} className="rh">
                  <td className="td" style={{fontFamily:"monospace",fontSize:11,color:T.inkFaint}}>{f.id}</td>
                  <td className="td"><button className="lbtn" onClick={()=>onOpenClient(f.client)} style={{color:T.gold,fontWeight:600,textDecoration:"underline"}}>{getClient(f.client)?.nom}</button></td>
                  <td className="td"><PoleBadge pole={f.pole}/></td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{f.desc}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{fmtDate(f.emise)}</td>
                  <td className="td" style={{color:f.statut==="En retard"?T.danger:T.inkMuted,fontSize:12,fontWeight:f.statut==="En retard"?700:400}}>{fmtDate(f.echeance)}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(f.montant)}</td>
                  <td className="td">
                    <div style={{display:"flex",gap:5,alignItems:"center",flexWrap:"wrap"}}>
                      <select className="sel" value={f.statut} onChange={e=>setFactures(fs=>fs.map(x=>x.id===f.id?{...x,statut:e.target.value}:x))}>
                        {["En attente","En retard","Payée"].map(s=><option key={s}>{s}</option>)}
                      </select>
                      {(f.statut==="En retard"||f.statut==="En attente")&&(
                        <button onClick={()=>{
                          const cl=(clients||[]).find(c=>c.id===f.client);
                          const email=cl?.email||"";
                          const sujet=encodeURIComponent(`Relance facture ${f.id} — Empire Pilotage`);
                          const corps=encodeURIComponent(`Bonjour${cl?.nom?` ${cl.nom}`:""}, \n\nNous vous rappelons que la facture ${f.id} d'un montant de ${f.montant?.toLocaleString("fr-FR")} € reste en attente de règlement.\n\nMerci de bien vouloir procéder au paiement dans les meilleurs délais.\n\nCordialement,\nEmpire Pilotage`);
                          window.open(`mailto:${email}?subject=${sujet}&body=${corps}`);
                        }} title="Envoyer une relance par email"
                          style={{background:"#FFF3E0",border:"1px solid #E8954A",borderRadius:5,padding:"2px 8px",cursor:"pointer",fontSize:10,fontWeight:700,color:"#C07030",whiteSpace:"nowrap"}}>
                          📧 Relance
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </Card>
        <Card>
          <Stitle>Flux inter-pôles — BTP → SASU Infographie</Stitle>
          <p style={{fontSize:12,color:T.inkMuted,marginBottom:14,lineHeight:1.6}}>Commandes internes de la structure BTP vers votre SASU.</p>
          <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>{["De","Vers","Projet","Montant","Date","Statut","Description"].map(h=><th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>
              {initFluxInterpoles.map(f=>(
                <tr key={f.id} className="rh">
                  <td className="td"><PoleBadge pole={f.de}/></td>
                  <td className="td"><PoleBadge pole={f.vers}/></td>
                  <td className="td" style={{fontWeight:600}}>{f.projet}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(f.montant)}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{fmtDate(f.date)}</td>
                  <td className="td"><StatutBadge statut={f.statut}/></td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{f.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  // Scroll vers la première facture en retard si badge actif
  const alertRef = React.useRef(null);
  React.useEffect(() => {
    setTimeout(() => {
      if (alertRef.current) {
        alertRef.current.scrollIntoView({behavior:"smooth", block:"center"});
      }
    }, 300);
  }, []);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{borderBottom:`1px solid ${T.border}`,display:"flex",gap:2,flexWrap:"wrap"}}>
        <TabBtn id="devis"      label="📋 Devis"/>
        <TabBtn id="finances"   label="💶 Factures & Flux"/>
        <TabBtn id="tresorerie" label="📈 Trésorerie 90j"/>
      </div>
      {tab==="devis"      && <PageDevis clients={clients}/>}
      {tab==="finances"   && <FinancesContent/>}
      {tab==="tresorerie" && <Tresorerie projets={projets} factures={factures} commandes3d={commandes3d}/>}
    </div>
  );
}

// ─── CRM ─────────────────────────────────────────────────────────────────────
// ─── CRM CLIENT FORM MODAL ───────────────────────────────────────────────────

function Tresorerie({projets, factures, commandes3d}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const today = new Date();

  // Générer 90 jours de prévisionnel intelligent
  const previsionnel = (() => {
    const days = [];
    let solde = 0;

    // Encaissements attendus : factures en attente
    const encaissements = factures
      .filter(f=>f.statut!=="Payée"&&(f.dateEcheance||f.echeance))
      .map(f=>({ date:new Date(f.dateEcheance||f.echeance), montant:f.montant, label:`Facture ${f.id}`, type:"encaissement", pole:f.pole }));

    // Encaissements projetés : projets en cours à terminer
    const projetsEnCours = projets
      .filter(p=>p.statut!=="Terminé"&&p.date&&p.montant>0)
      .map(p=>({ date:new Date(p.date), montant:p.montant*0.7, label:p.nom, type:"projection", pole:p.pole }));

    // Commandes 3D en production
    const cmd3dEnCours = commandes3d
      .filter(c=>["En production","En attente paiement"].includes(c.statut)&&c.dateEcheance)
      .map(c=>({ date:new Date(c.dateEcheance||c.date), montant:c.montant, label:`Cmd ${c.id}`, type:"encaissement", pole:"print3d" }));

    const allFlux = [...encaissements,...projetsEnCours,...cmd3dEnCours];

    // Construire courbe sur 90 jours
    for (let i=0;i<91;i+=3) {
      const d = new Date(today);
      d.setDate(d.getDate()+i);
      const label = d.toLocaleDateString("fr-FR",{day:"numeric",month:"short"});

      // Flux dans les 3 prochains jours
      const flux = allFlux.filter(f=>{
        const diff = Math.ceil((f.date-d)/86400000);
        return diff>=0&&diff<3;
      });
      const entrees = flux.reduce((s,f)=>s+f.montant,0);
      solde += entrees;

      days.push({
        label, date:d.toISOString().slice(0,10),
        entrees, solde:Math.max(0,solde),
        projete:flux.some(f=>f.type==="projection"),
      });
    }
    return days;
  })();

  const totalAttendu  = factures.filter(f=>f.statut!=="Payée").reduce((s,f)=>s+f.montant,0);
  const totalRetard   = factures.filter(f=>f.statut==="En retard").reduce((s,f)=>s+f.montant,0);
  const totalProjet   = projets.filter(p=>p.statut!=="Terminé").reduce((s,p)=>s+p.montant*0.7,0);
  const prevision90   = previsionnel[previsionnel.length-1]?.solde||0;

  // Flux à venir détaillés
  const prochains = [
    ...factures.filter(f=>f.statut!=="Payée"&&(f.dateEcheance||f.echeance)).map(f=>({
      date:f.dateEcheance||f.echeance,label:`Facture ${f.id}`,montant:f.montant,
      type:"facture",pole:f.pole,jours:Math.ceil((new Date(f.dateEcheance||f.echeance)-today)/86400000)
    })),
    ...projets.filter(p=>p.statut!=="Terminé"&&p.date).map(p=>({
      date:p.date,label:p.nom,montant:p.montant*0.7,type:"projet",pole:p.pole,
      jours:Math.ceil((new Date(p.date)-today)/86400000)
    })),
  ].filter(f=>f.jours>=0&&f.jours<=90).sort((a,b)=>a.jours-b.jours).slice(0,10);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <KpiCard label="Factures à encaisser" value={fmt(totalAttendu)} sub={`${factures.filter(f=>f.statut!=="Payée").length} factures en attente`} accent={T.gold}/>
        <KpiCard label="En retard" value={fmt(totalRetard)} sub={`${factures.filter(f=>f.statut==="En retard").length} factures`} accent={totalRetard>0?T.danger:T.ok}/>
        <KpiCard label="CA projets en cours" value={fmt(totalProjet)} sub="Estimation 70% à facturer" accent={T.infoPrimary}/>
        <KpiCard label="Prévision à 90 jours" value={fmt(prevision90)} sub="Entrées cumulées estimées" accent={T.print3dPrimary}/>
      </div>

      {/* Courbe prévisionnel */}
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <Stitle style={{marginBottom:0}}>Trésorerie prévisionnelle — 90 jours</Stitle>
          <div style={{display:"flex",gap:12}}>
            <div style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:10,height:10,borderRadius:2,background:T.gold}}/><span style={{fontSize:11,color:T.inkMuted}}>Encaissements cumulés</span></div>
            <div style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:10,height:10,borderRadius:2,background:T.infoPrimary}}/><span style={{fontSize:11,color:T.inkMuted}}>Entrées du jour</span></div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={previsionnel} margin={{top:0,right:0,left:0,bottom:0}}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
            <XAxis dataKey="label" tick={{fontSize:9,fontFamily:"Syne",fill:T.inkMuted}} interval={4}/>
            <YAxis tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}k`:v} yAxisId="left"/>
            <YAxis yAxisId="right" orientation="right" tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}k`:v}/>
            <Tooltip formatter={v=>fmt(v)} contentStyle={{fontFamily:"Syne",fontSize:12}} labelStyle={{fontWeight:700}}/>
            <Bar yAxisId="right" dataKey="entrees" name="Entrées" fill={T.infoPrimary} opacity={0.7} radius={[3,3,0,0]}/>
            <Bar yAxisId="left"  dataKey="solde"   name="Cumulé"  fill={T.gold} opacity={0.85} radius={[3,3,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
        <p style={{fontSize:11,color:T.inkFaint,marginTop:8,fontFamily:"Syne,sans-serif"}}>
          Basé sur vos factures en attente + projets en cours (70% du montant). Prévision indicative.
        </p>
      </Card>

      {/* Prochains flux */}
      <Card>
        <Stitle>Prochains encaissements attendus — 90 jours</Stitle>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {["Date","Libellé","Pôle","Montant","Échéance"].map(h=><th key={h} className="th">{h}</th>)}
          </tr></thead>
          <tbody>
            {prochains.map((f,i)=>(
              <tr key={i} className="rh">
                <td className="td" style={{fontSize:12,color:T.inkMuted}}>{f.date}</td>
                <td className="td" style={{fontWeight:600}}>{f.label}</td>
                <td className="td"><PoleBadge pole={f.pole}/></td>
                <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(f.montant)}</td>
                <td className="td">
                  <span style={{fontSize:11,fontWeight:700,color:f.jours<=7?T.danger:f.jours<=30?T.warn:T.ok}}>
                    {f.jours===0?"Aujourd'hui":f.jours===1?"Demain":`J+${f.jours}`}
                  </span>
                </td>
              </tr>
            ))}
            {prochains.length===0&&<tr><td colSpan={5} style={{textAlign:"center",padding:"20px",color:T.inkFaint,fontSize:13}}>Aucun encaissement prévu</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ─── PAGES ARRAY ──────────────────────────────────────────────────────────────
// SVG Icons

function PageDevis({clients}) {
  const isMobile = useMobile();
  const [devisList, setDevis] = useState(initDevis);
  const [modal, setModal]     = useState(null);   // null | false (new) | devis
  const {sorted, sortKey, sortDir, toggle} = useSorted(devisList,"dateCreation","desc");

  const save = (d) => {
    if (devisList.find(x=>x.id===d.id)) setDevis(ds=>ds.map(x=>x.id===d.id?d:x));
    else setDevis(ds=>[...ds,{...d,id:Date.now()}]);
  };

  const dupliquer = (d) => {
    const copy = {...d, id:Date.now(), numero:_nextDevisNum(), statut:"Brouillon",
      dateCreation:new Date().toISOString().slice(0,10),
      dateValidite:new Date(Date.now()+30*86400000).toISOString().slice(0,10),
      lignes:d.lignes.map(l=>({...l,id:Date.now()+Math.random()}))
    };
    setDevis(ds=>[...ds,copy]);
  };

  const caTotal   = devisList.reduce((s,d)=>s+calcHT(d.lignes),0);
  const acceptes  = devisList.filter(d=>d.statut==="Accepté");
  const caAccepte = acceptes.reduce((s,d)=>s+calcHT(d.lignes),0);
  const enAttente = devisList.filter(d=>d.statut==="Envoyé");
  const txConv    = devisList.length>0 ? Math.round((acceptes.length/devisList.length)*100) : 0;

  const joursRestants = (d) => {
    const j = Math.ceil((new Date(d.dateValidite)-new Date())/86400000);
    if (j<0)  return <span style={{color:T.danger,fontSize:11,fontWeight:700}}>Expiré</span>;
    if (j<=7) return <span style={{color:T.warn,fontSize:11,fontWeight:700}}>J-{j}</span>;
    return <span style={{color:T.ok,fontSize:11}}>J-{j}</span>;
  };

  const statutColor = (s) => ({
    "Brouillon":[T.surfaceAlt,T.inkMuted], "Envoyé":[T.warnBg,T.warn],
    "Accepté":[T.okBg,T.ok], "Refusé":[T.dangerBg,T.danger], "Expiré":[T.surfaceAlt,T.inkFaint],
  }[s]||[T.surfaceAlt,T.inkMuted]);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {modal!==null && <DevisModal devis={modal||null} clients={clients} onClose={()=>setModal(null)} onSave={save}/>}

      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <KpiCard label="CA devisé total" value={fmt(caTotal)} sub={`${devisList.length} devis émis`} accent={T.gold}/>
        <KpiCard label="CA accepté" value={fmt(caAccepte)} sub={`${acceptes.length} devis signés`} accent={T.ok}/>
        <KpiCard label="En attente de réponse" value={enAttente.length} sub={fmt(enAttente.reduce((s,d)=>s+calcHT(d.lignes),0))} accent={T.warn}/>
        <KpiCard label="Taux de conversion" value={`${txConv}%`} sub="Devis acceptés / émis" accent={txConv>=50?T.ok:T.warn}/>
      </div>

      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <Stitle style={{marginBottom:0}}>Devis</Stitle>
          <div style={{display:"flex",gap:8}}>
            <select onChange={e=>{
              if(!e.target.value) return;
              const modele = initModelsDevis.find(m=>m.id===Number(e.target.value));
              if(modele) setModal({...modele, id:null, numero:_nextDevisNum(), client:clients[0]?.id, statut:"Brouillon", dateCreation:new Date().toISOString().split("T")[0], dateValidite:new Date(Date.now()+30*86400000).toISOString().split("T")[0], objet:modele.nom, notes:""});
              e.target.value="";
            }} className="sel" style={{padding:"7px 12px",fontSize:12}}>
              <option value="">📋 Depuis un modèle…</option>
              {initModelsDevis.map(m=><option key={m.id} value={m.id}>{m.nom}</option>)}
            </select>
            <button onClick={()=>setModal(false)} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"7px 16px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              ✚ Nouveau devis
            </button>
          </div>
        </div>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["numero","N°"],["client","Client"],["objet","Objet"],["statut","Statut"],["dateCreation","Émis le"],["dateValidite","Validité"],["ht","Montant HT"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
            ))}
            <th className="th" style={{width:120}}></th>
          </tr></thead>
          <tbody>
            {sorted.map(d=>{
              const cl = clients.find(c=>c.id===d.client);
              const ht = calcHT(d.lignes);
              const [bg,col] = statutColor(d.statut);
              return (
                <tr key={d.id} className="rh">
                  <td className="td" style={{fontFamily:"monospace",fontSize:12,fontWeight:700,color:T.gold}}>{d.numero}</td>
                  <td className="td" style={{fontWeight:600}}>{cl?.nom}</td>
                  <td className="td" style={{maxWidth:220,color:T.inkMuted,fontSize:12}}><span style={{display:"block",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{d.objet}</span></td>
                  <td className="td"><span className="pill" style={{background:bg,color:col}}>{d.statut}</span></td>
                  <td className="td" style={{fontSize:12,color:T.inkMuted}}>{fmtDate(d.dateCreation)}</td>
                  <td className="td">{joursRestants(d)}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(ht)}</td>
                  <td className="td">
                    <div style={{display:"flex",gap:5}}>
                      <button onClick={()=>setModal(d)} style={{background:T.goldLight,border:`1px solid ${T.gold}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.goldDark,cursor:"pointer",fontFamily:"Syne,sans-serif",fontWeight:600}}>✎</button>
                      <button onClick={()=>genererDevisPDF(d,cl)} style={{background:T.ink,color:T.goldLight,border:"none",borderRadius:6,padding:"3px 9px",fontSize:11,cursor:"pointer",fontFamily:"Syne,sans-serif",fontWeight:600}}>⬇ PDF</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE — TABLEAU DE BORD POSEUR
// ═══════════════════════════════════════════════════════════════════════════════

// Données poseurs avec tokens d'accès

export { FinancesTresorerie, Tresorerie };
