import React, { useState, useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { T } from "../theme.js";
import { POLES, initClients, initStocks } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, niveauStock, getWeekRange } from "../utils.jsx";
import { Card, ScrollTable, MobileCard, McRow, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, KpiCard } from "../components/UI.jsx";

function Dashboard({projets, setProjets, factures, setFactures, commandes3d, onOpenProjet, onOpenClient}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [dashTab, setDashTab] = useState("overview");
  const [statVue, setStatVue] = useState("ca");
  const [travauxVue, setTravauxVue] = useState("ca");

  const { mon, sun } = getWeekRange();
  const factSemaine    = factures.filter(f=>{ const d=new Date(f.emise); return d>=mon&&d<=sun; });
  const montantSemaine = factSemaine.reduce((s,f)=>s+f.montant,0);
  const chantiersActifs   = projets.filter(p=>["En cours","Planifié"].includes(p.statut));
  const factEnAttente  = factures.filter(f=>f.statut!=="Payée");
  const factEnRetard   = factures.filter(f=>f.statut==="En retard");
  const montantAttente = factEnAttente.reduce((s,f)=>s+f.montant,0);
  const caTotal        = projets.reduce((s,p)=>s+p.montant,0);

  // Pôles BTP — 4 types de travaux
  const POLES_BTP = [
    {key:"btp",     label:"Gros Œuvre",   color:"#2B5EA7"},
    {key:"info",    label:"Second Œuvre", color:"#3A7A6A"},
    {key:"print3d", label:"Rénovation",   color:"#7A5A2A"},
    {key:"interne", label:"Coordination", color:"#4A6080"},
  ];
  const polesData = POLES_BTP.map(p => {
    const pp = projets.filter(x=>x.pole===p.key);
    const ca = pp.reduce((s,x)=>s+x.montant,0);
    const h  = pp.reduce((s,x)=>s+(x.heuresSaisies||0),0);
    return {...p, ca, heures:h, renta:h>0?Math.round(ca/h):0, nb:pp.length};
  });

  // Répartition par type de travaux (sous-catégories BTP)
  const TRAVAUX_CATS = [
    {name:"Terrassement / Fondations", pole:"btp",    share:.35},
    {name:"Maçonnerie / Gros Œuvre",   pole:"btp",    share:.30},
    {name:"Charpente / Couverture",     pole:"btp",    share:.15},
    {name:"Plâtrerie / Cloisons",       pole:"info",   share:.25},
    {name:"Revêtements / Carrelage",    pole:"info",   share:.40},
    {name:"Peinture",                   pole:"info",   share:.35},
    {name:"Ravalement",                 pole:"print3d",share:.55},
    {name:"Rénovation intérieure",      pole:"print3d",share:.45},
  ];
  const RCOLORS = ["#2B5EA7","#3A7A6A","#7A5A2A","#4A6080","#5A8A5A","#8A6B4A","#4A5A8A","#8A4A5A"];
  const travauxCats = TRAVAUX_CATS.map((cat,i)=>{
    const poleCA = projets.filter(p=>p.pole===cat.pole).reduce((s,p)=>s+p.montant,0);
    return {name:cat.name, ca:Math.round(poleCA*cat.share), color:RCOLORS[i]};
  }).filter(c=>c.ca>0);

  const urgents = projets.filter(p=>p.statut!=="Terminé").sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  const {sorted:sortedF, sortKey:sf, sortDir:sdf, toggle:tf} = useSorted(factEnAttente,"echeance");

  const alertes = [
    ...factEnRetard.map(f=>({msg:`Facture ${f.id} en retard — ${fmt(f.montant)} · ${getClient(f.client)?.nom||""}`, level:"danger"})),
    ...initStocks.filter(s=>niveauStock(s)==="critique").map(s=>({msg:`Stock CRITIQUE : ${s.nom} (${s.qty} ${s.unite} restants)`, level:"danger"})),
    ...initStocks.filter(s=>niveauStock(s)==="bas").map(s=>({msg:`Stock BAS : ${s.nom} — réassort recommandé`, level:"warn"})),
    {msg:"Chantier Nexity Grand Est — Réception provisoire prévue le 15 octobre", level:"warn"},
  ];

  const infos = [
    {msg:"RDV de chantier Mairie de Nancy — Présentation avancement extension · Mardi 5 août 14h00", icon:"📅"},
    {msg:"Devis Copropriété Les Pins accepté — Ravalement façade 42 m² · Démarrage prévu septembre", icon:"✅"},
    {msg:"Appel d'offres Communauté de Communes Est — Date limite dépôt dossier : 30 août 2025", icon:"📋"},
    {msg:"Réunion bilan Q2 équipe chantier · Vendredi 25 juillet 10h00", icon:"🤝"},
  ];

  const renderPct = ({cx,cy,midAngle,innerRadius,outerRadius,percent}) => {
    if (percent<0.06) return null;
    const R=Math.PI/180, r=innerRadius+(outerRadius-innerRadius)*.55;
    const x=cx+r*Math.cos(-midAngle*R), y=cy+r*Math.sin(-midAngle*R);
    return <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700}>{`${(percent*100).toFixed(0)}%`}</text>;
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>

      {/* Tabs */}
      <div style={{display:"flex",borderBottom:`1px solid ${T.border}`,marginBottom:4}}>
        {[["overview","Vue d'ensemble"],["stats","Statistiques"]].map(([t,l])=>(
          <button key={t} onClick={()=>setDashTab(t)} style={{background:"none",border:"none",cursor:"pointer",padding:"9px 18px",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:dashTab===t?700:400,color:dashTab===t?T.gold:T.inkMuted,borderBottom:dashTab===t?`2px solid ${T.gold}`:"2px solid transparent",marginBottom:-1}}>
            {l}
          </button>
        ))}
      </div>

      {dashTab==="stats" && <DashboardStats projets={projets} factures={factures} commandes3d={commandes3d}/>}
      {dashTab==="overview" && <>

      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <KpiCard label="CA total chantiers" value={fmt(caTotal)} sub={`${projets.length} chantiers`} accent={T.gold}/>
        <KpiCard label="Facturé cette semaine" value={fmt(montantSemaine)} sub={`${factSemaine.length} facture(s)`} accent={T.infoPrimary}/>
        <KpiCard label="Chantiers actifs" value={chantiersActifs.length} sub="En cours + planifiés" accent={T.btpPrimary}/>
        <KpiCard label="Factures en attente" value={fmt(montantAttente)} sub={`${factEnRetard.length} en retard`} accent={factEnRetard.length>0?T.danger:T.warn}/>
      </div>

      {/* Graphes */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:20}}>

        {/* Stats par type de travaux */}
        <Card>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <Stitle style={{marginBottom:0}}>CA par type de travaux</Stitle>
            <select className="sel" value={statVue} onChange={e=>setStatVue(e.target.value)}>
              <option value="ca">Répartition CA</option>
              <option value="renta">Rentabilité (€/h)</option>
              <option value="nb">Nombre de chantiers</option>
            </select>
          </div>
          {statVue==="ca" && <>
            <ResponsiveContainer width="100%" height={155}>
              <PieChart>
                <Pie data={polesData.filter(p=>p.ca>0)} cx="50%" cy="50%" outerRadius={65} dataKey="ca" nameKey="label" labelLine={false} label={renderPct}>
                  {polesData.map((p,i)=><Cell key={i} fill={p.color}/>)}
                </Pie>
                <Tooltip formatter={v=>fmt(v)} contentStyle={{fontFamily:"Syne",fontSize:12}}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{display:"flex",gap:12,flexWrap:"wrap",justifyContent:"center",marginTop:6}}>
              {polesData.filter(p=>p.ca>0).map(p=>(
                <span key={p.key} style={{fontSize:11,color:p.color,fontWeight:700}}>● {p.label}: {fmt(p.ca)}</span>
              ))}
            </div>
          </>}
          {statVue==="renta" && (
            <ResponsiveContainer width="100%" height={185}>
              <BarChart data={polesData} margin={{top:0,right:0,left:-10,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
                <XAxis dataKey="label" tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}}/>
                <YAxis tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} unit="€"/>
                <Tooltip formatter={v=>[`${v} €/h`,"Rentabilité"]} contentStyle={{fontFamily:"Syne",fontSize:12}}/>
                <Bar dataKey="renta" radius={[5,5,0,0]}>{polesData.map((p,i)=><Cell key={i} fill={p.color}/>)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
          {statVue==="nb" && (
            <ResponsiveContainer width="100%" height={185}>
              <BarChart data={polesData} margin={{top:0,right:0,left:-10,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
                <XAxis dataKey="label" tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}}/>
                <YAxis tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} allowDecimals={false}/>
                <Tooltip formatter={v=>[`${v} chantier(s)`,"Nombre"]} contentStyle={{fontFamily:"Syne",fontSize:12}}/>
                <Bar dataKey="nb" radius={[5,5,0,0]}>{polesData.map((p,i)=><Cell key={i} fill={p.color}/>)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Répartition par nature de travaux */}
        <Card>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <Stitle style={{marginBottom:0}}>Nature des travaux</Stitle>
            <select className="sel" value={travauxVue} onChange={e=>setTravauxVue(e.target.value)}>
              <option value="ca">CA estimé</option>
              <option value="nb">Nb chantiers</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={155}>
            <PieChart>
              <Pie data={travauxCats} cx="50%" cy="50%" outerRadius={65} dataKey="ca" nameKey="name" labelLine={false} label={renderPct}>
                {travauxCats.map((_,i)=><Cell key={i} fill={RCOLORS[i]}/>)}
              </Pie>
              <Tooltip formatter={v=>fmt(v)} contentStyle={{fontFamily:"Syne",fontSize:12}}/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"center",marginTop:6}}>
            {travauxCats.map((d,i)=>(
              <span key={d.name} style={{fontSize:10,color:RCOLORS[i],fontWeight:700}}>● {d.name}</span>
            ))}
          </div>
        </Card>
      </div>

      {/* CA mensuel */}
      <Card>
        <Stitle>Évolution du CA — 12 derniers mois</Stitle>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={(() => {
            const moisMap = {};
            for (let i=11;i>=0;i--) {
              const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-i);
              const key=d.toISOString().slice(0,7);
              moisMap[key]={mois:key,label:d.toLocaleDateString("fr-FR",{month:"short",year:"2-digit"}),grosOeuvre:0,secondOeuvre:0,renovation:0};
            }
            projets.forEach(p=>{
              if(!p.date) return;
              const k=p.date.slice(0,7);
              if(moisMap[k]){
                if(p.pole==="btp")     moisMap[k].grosOeuvre  += p.montant;
                else if(p.pole==="info")    moisMap[k].secondOeuvre += p.montant;
                else if(p.pole==="print3d") moisMap[k].renovation   += p.montant;
              }
            });
            return Object.values(moisMap);
          })()} margin={{top:0,right:0,left:0,bottom:0}}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
            <XAxis dataKey="label" tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}}/>
            <YAxis tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}k`:v}/>
            <Tooltip formatter={v=>fmt(v)} contentStyle={{fontFamily:"Syne",fontSize:12}}/>
            <Legend wrapperStyle={{fontFamily:"Syne",fontSize:11}}/>
            <Bar dataKey="grosOeuvre"  name="Gros Œuvre"   stackId="a" fill="#2B5EA7"/>
            <Bar dataKey="secondOeuvre" name="Second Œuvre" stackId="a" fill="#3A7A6A"/>
            <Bar dataKey="renovation"  name="Rénovation"   stackId="a" fill="#7A5A2A" radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Chantiers récents */}
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <Stitle style={{marginBottom:0}}>Chantiers récents</Stitle>
          <span style={{fontSize:11,color:T.inkFaint}}>6 derniers</span>
        </div>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":isTablet?"repeat(2,1fr)":"repeat(3,1fr)",gap:12}}>
          {projets.slice(0,6).map(p=>{
            const cl=getClient(p.client);
            const jours=p.date?Math.ceil((new Date(p.date)-new Date())/86400000):null;
            const sc=p.statut==="Terminé"?T.ok:p.statut==="En cours"?T.gold:p.statut==="Planifié"?T.infoPrimary:T.inkFaint;
            return (
              <div key={p.id} onClick={()=>onOpenProjet(p)}
                style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:12,padding:"13px 15px",cursor:"pointer",borderLeft:`3px solid ${sc}`,transition:"box-shadow .15s"}}
                onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,.1)"}
                onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                  <p style={{fontWeight:700,fontSize:13,color:T.ink,flex:1,paddingRight:6,lineHeight:1.3}}>{p.nom}</p>
                  <PoleBadge pole={p.pole}/>
                </div>
                <p style={{fontSize:11,color:T.inkMuted,marginBottom:8}}>{cl?.nom||"—"}</p>
                <div style={{height:3,background:T.border,borderRadius:2,overflow:"hidden",marginBottom:7}}>
                  <div style={{height:"100%",width:(p.avancement||0)+"%",background:p.avancement===100?T.ok:T.gold,borderRadius:2}}/>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{fontSize:11,fontWeight:700,color:sc,background:sc+"22",borderRadius:4,padding:"2px 7px"}}>{p.statut}</span>
                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                    {p.montant>0&&<span style={{fontSize:12,fontWeight:700,color:T.gold}}>{fmt(p.montant)}</span>}
                    {jours!==null&&<span style={{fontSize:10,color:jours<=7?T.danger:T.inkFaint}}>J-{Math.max(0,jours)}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Factures */}
      <Card>
        <Stitle>Factures en attente de règlement</Stitle>
        {/* Mobile cards */}
        <div className="mobile-card" style={{display:"none"}}>
          {sortedF.map(f=>{
            const cl=getClient(f.client);
            return (
              <MobileCard key={f.id} accentColor={f.statut==="En retard"?T.danger:T.gold}>
                <McRow value={cl?.nom||"—"} right={<span style={{fontWeight:700,color:T.gold,fontSize:13}}>{fmt(f.montant)}</span>}/>
                <div style={{fontSize:11,color:T.inkMuted,marginBottom:6}}>{f.desc}</div>
                <div style={{display:"flex",gap:8,alignItems:"center",justifyContent:"space-between"}}>
                  <StatutBadge statut={f.statut}/>
                  <span style={{fontSize:11,color:f.statut==="En retard"?T.danger:T.inkFaint}}>Éch. {fmtDate(f.echeance)}</span>
                  <select className="sel" value={f.statut} onChange={e=>setFactures(fs=>fs.map(x=>x.id===f.id?{...x,statut:e.target.value}:x))}>
                    {["En attente","En retard","Payée"].map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>
              </MobileCard>
            );
          })}
        </div>
        {/* Desktop table */}
        <div className="desktop-table">
        <ScrollTable>
          <thead><tr>
            {[["id","N°"],["client","Donneur d'ordre"],["pole","Type"],["desc","Désignation"],["montant","Montant"],["echeance","Échéance"],["statut","Statut"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sf} sortDir={sdf} toggle={tf}/>
            ))}
          </tr></thead>
          <tbody>
            {sortedF.map(f=>(
              <tr key={f.id} className="rh">
                <td className="td" style={{fontFamily:"monospace",fontSize:11,color:T.inkFaint}}>{f.id}</td>
                <td className="td"><button className="lbtn" onClick={()=>onOpenClient(f.client)} style={{color:T.inkMuted,textDecoration:"underline",fontSize:12}}>{getClient(f.client)?.nom}</button></td>
                <td className="td"><PoleBadge pole={f.pole}/></td>
                <td className="td" style={{color:T.inkMuted,fontSize:12}}>{f.desc}</td>
                <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(f.montant)}</td>
                <td className="td" style={{color:f.statut==="En retard"?T.danger:T.inkMuted,fontSize:12,fontWeight:f.statut==="En retard"?700:400}}>{fmtDate(f.echeance)}</td>
                <td className="td">
                  <select className="sel" value={f.statut} onChange={e=>{
                    const v=e.target.value;
                    setFactures(fs=>fs.map(x=>x.id===f.id?{...x,statut:v}:x));
                  }}>
                    {["En attente","En retard","Payée"].map(s=><option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </ScrollTable>
        </div>
      </Card>

      {/* Alertes + Infos */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:20}}>
        <Card style={{borderTop:`3px solid ${T.danger}`}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
            <span style={{fontSize:16}}>⚠</span>
            <Stitle style={{marginBottom:0}}>Alertes & Rappels</Stitle>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:7}}>
            {alertes.length===0&&<p style={{fontSize:12,color:T.inkFaint,fontStyle:"italic"}}>Aucune alerte active.</p>}
            {alertes.map((a,i)=>(
              <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"9px 13px",borderRadius:9,background:a.level==="danger"?T.dangerBg:T.warnBg,borderLeft:`3px solid ${a.level==="danger"?T.danger:T.warn}`}}>
                <span style={{fontSize:13,flexShrink:0}}>{a.level==="danger"?"🔴":"🟡"}</span>
                <span style={{fontSize:12,color:T.ink,lineHeight:1.5}}>{a.msg}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card style={{borderTop:`3px solid ${T.ok}`}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
            <span style={{fontSize:16}}>💡</span>
            <Stitle style={{marginBottom:0}}>Infos & Agenda chantier</Stitle>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:7}}>
            {infos.map((info,i)=>(
              <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"9px 13px",borderRadius:9,background:T.okBg,borderLeft:`3px solid ${T.ok}`}}>
                <span style={{fontSize:13,flexShrink:0}}>{info.icon}</span>
                <span style={{fontSize:12,color:T.ink,lineHeight:1.5}}>{info.msg}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>}
    </div>
  );
}

function DashboardStats({projets, factures, commandes3d}) {
  const isMobile = useMobile();
  const [annee, setAnnee] = useState(new Date().getFullYear());

  const MOIS_LABELS = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];
  const caParMois = MOIS_LABELS.map((label,i)=>{
    const gros  = projets.filter(p=>p.pole==="btp"&&p.date&&new Date(p.date).getMonth()===i&&new Date(p.date).getFullYear()===annee).reduce((s,p)=>s+p.montant,0);
    const second = projets.filter(p=>p.pole==="info"&&p.date&&new Date(p.date).getMonth()===i&&new Date(p.date).getFullYear()===annee).reduce((s,p)=>s+p.montant,0);
    const renov  = projets.filter(p=>p.pole==="print3d"&&p.date&&new Date(p.date).getMonth()===i&&new Date(p.date).getFullYear()===annee).reduce((s,p)=>s+p.montant,0);
    return {label, gros, second, renov, total:gros+second+renov};
  });

  const caAnnee = caParMois.reduce((s,m)=>s+m.total,0);
  const moisMeilleur = caParMois.reduce((best,m)=>m.total>best.total?m:best,caParMois[0]);
  const factPayees = factures.filter(f=>f.statut==="Payée").length;
  const txPaiement = factures.length>0?Math.round((factPayees/factures.length)*100):0;
  const caGros   = projets.filter(p=>p.pole==="btp").reduce((s,p)=>s+p.montant,0);
  const caSecond = projets.filter(p=>p.pole==="info").reduce((s,p)=>s+p.montant,0);
  const caRenov  = projets.filter(p=>p.pole==="print3d").reduce((s,p)=>s+p.montant,0);
  const caGlobal = caGros+caSecond+caRenov;

  const topClients = (() => {
    const map = {};
    projets.forEach(p=>{ if(!p.client) return; map[p.client]=(map[p.client]||0)+p.montant; });
    return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,ca])=>({id:Number(id),ca,nom:initClients.find(c=>c.id===Number(id))?.nom||`Client #${id}`}));
  })();

  const parStatut = ["À faire","Planifié","En cours","Terminé"].map(s=>({statut:s, count:projets.filter(p=>p.statut===s).length}));

  const StatCard = ({label,value,sub,color}) => (
    <div style={{background:T.surface,borderRadius:12,padding:"16px 18px",border:`1px solid ${T.border}`,borderLeft:`3px solid ${color||T.gold}`}}>
      <p style={{fontSize:20,fontWeight:700,color:color||T.gold,fontFamily:"'Playfair Display',serif"}}>{value}</p>
      <p style={{fontSize:11,fontWeight:700,color:T.ink,fontFamily:"Syne,sans-serif",marginTop:2}}>{label}</p>
      {sub&&<p style={{fontSize:11,color:T.inkFaint,marginTop:2}}>{sub}</p>}
    </div>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <span style={{fontSize:11,color:T.inkFaint,fontWeight:700,textTransform:"uppercase",letterSpacing:".08em"}}>Année :</span>
        {[annee-1,annee,annee+1].map(a=>(
          <button key={a} onClick={()=>setAnnee(a)}
            style={{background:annee===a?T.gold:T.surfaceAlt,color:annee===a?"#fff":T.inkMuted,border:`1px solid ${annee===a?T.gold:T.border}`,borderRadius:8,padding:"5px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:annee===a?700:400}}>{a}</button>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <StatCard label="CA total" value={fmt(caAnnee)} sub={`Année ${annee}`} color={T.gold}/>
        <StatCard label="Meilleur mois" value={moisMeilleur.label} sub={fmt(moisMeilleur.total)} color={T.ok}/>
        <StatCard label="Taux règlement" value={`${txPaiement}%`} sub={`${factPayees}/${factures.length} factures réglées`} color={txPaiement>=80?T.ok:T.warn}/>
        <StatCard label="Chantiers actifs" value={projets.filter(p=>["En cours","Planifié"].includes(p.statut)).length} sub="En cours ou planifiés" color={T.btpPrimary}/>
      </div>
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <Stitle style={{marginBottom:0}}>CA mensuel {annee} — par type de travaux</Stitle>
          <span style={{fontSize:12,fontWeight:700,color:T.gold}}>{fmt(caAnnee)}</span>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={caParMois} margin={{top:0,right:0,left:0,bottom:0}}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
            <XAxis dataKey="label" tick={{fontSize:11,fontFamily:"Syne",fill:T.inkMuted}}/>
            <YAxis tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}k`:v}/>
            <Tooltip formatter={v=>fmt(v)} contentStyle={{fontFamily:"Syne",fontSize:12}}/>
            <Legend wrapperStyle={{fontFamily:"Syne",fontSize:11}}/>
            <Bar dataKey="gros"   name="Gros Œuvre"   stackId="a" fill="#2B5EA7"/>
            <Bar dataKey="second" name="Second Œuvre"  stackId="a" fill="#3A7A6A"/>
            <Bar dataKey="renov"  name="Rénovation"    stackId="a" fill="#7A5A2A" radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:20}}>
        <Card>
          <Stitle>Répartition CA par activité</Stitle>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {[["Gros Œuvre",caGros,"#2B5EA7"],["Second Œuvre",caSecond,"#3A7A6A"],["Rénovation",caRenov,"#7A5A2A"]].map(([label,ca,color])=>(
              <div key={label}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:12,fontWeight:600,color:T.ink}}>{label}</span>
                  <span style={{fontSize:12,fontWeight:700,color}}>{fmt(ca)} · {caGlobal>0?Math.round(ca/caGlobal*100):0}%</span>
                </div>
                <div style={{height:8,background:T.border,borderRadius:4,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${caGlobal>0?Math.round(ca/caGlobal*100):0}%`,background:color,borderRadius:4,transition:"width .4s"}}/>
                </div>
              </div>
            ))}
            <div style={{marginTop:8,paddingTop:10,borderTop:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between"}}>
              <span style={{fontSize:12,color:T.inkMuted}}>CA global</span>
              <span style={{fontSize:14,fontWeight:700,color:T.gold,fontFamily:"'Playfair Display',serif"}}>{fmt(caGlobal)}</span>
            </div>
          </div>
        </Card>
        <Card>
          <Stitle>Top 5 donneurs d'ordre</Stitle>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {topClients.map((tc,i)=>(
              <div key={tc.id} style={{display:"flex",gap:10,alignItems:"center"}}>
                <div style={{width:22,height:22,borderRadius:"50%",background:i===0?T.gold:T.surfaceAlt,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:i===0?"#fff":T.inkFaint,flexShrink:0}}>{i+1}</div>
                <div style={{flex:1}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                    <span style={{fontSize:12,fontWeight:600,color:T.ink}}>{tc.nom}</span>
                    <span style={{fontSize:12,fontWeight:700,color:T.gold}}>{fmt(tc.ca)}</span>
                  </div>
                  <div style={{height:4,background:T.border,borderRadius:2,overflow:"hidden"}}>
                    <div style={{height:"100%",width:`${topClients[0]?.ca>0?Math.round(tc.ca/topClients[0].ca*100):0}%`,background:i===0?T.gold:T.inkFaint,borderRadius:2}}/>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card>
        <Stitle>Chantiers par statut</Stitle>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:12}}>
          {parStatut.map(({statut,count})=>{
            const color=statut==="Terminé"?T.ok:statut==="En cours"?T.gold:statut==="Planifié"?T.infoPrimary:T.inkFaint;
            return (
              <div key={statut} style={{background:T.surfaceAlt,borderRadius:10,padding:"14px 16px",textAlign:"center",border:`1px solid ${T.border}`,borderTop:`3px solid ${color}`}}>
                <p style={{fontSize:28,fontWeight:700,color,fontFamily:"'Playfair Display',serif"}}>{count}</p>
                <p style={{fontSize:11,color:T.inkMuted,marginTop:4}}>{statut}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export { Dashboard, DashboardStats };
