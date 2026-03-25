import React, { useState, useEffect, useMemo, useRef } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import { T } from "../theme.js";
import { POLES, initStocks, initEquipes, chantiersMap } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted, niveauStock, initPoseurs, MAINTENANCE_RESINE, MAINTENANCE_FDM, MACHINES } from "../utils.jsx";
import { genererFicheChantier, genererEmailPoseur } from "../pdf-generators.jsx";
import { Card, ScrollTable, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, KpiCard } from "../components/UI.jsx";

function Stocks() {
  const btpStocks = initStocks.filter(s=>s.categorie==="Gros Œuvre");
  const [stocks, setStocks] = useState(btpStocks);
  const {sorted, sortKey, sortDir, toggle} = useSorted(stocks);
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <Card>
        <Stitle>Stocks matériaux BTP</Stitle>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["nom","Matériau"],["categorie","Catégorie"],["qty","Quantité"],["seuil","Seuil"],["prixAchat","Prix achat"],["prixVente","Tarif vente"]].map(([c,l])=>(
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
                  <td className="td"><span className="pill" style={{background:T.surfaceAlt,color:T.inkMuted}}>{s.categorie}</span></td>
                  <td className="td">
                    <div style={{display:"flex",gap:5,alignItems:"center"}}>
                      <input type="number" className="inp" value={s.qty} step="0.1" onChange={e=>setStocks(ss=>ss.map(x=>x.id===s.id?{...x,qty:parseFloat(e.target.value)||0}:x))}/>
                      <span style={{fontSize:11,color:T.inkFaint}}>{s.unite}</span>
                    </div>
                  </td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{s.seuil} {s.unite}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{s.prixAchat} €/{s.unite}</td>
                  <td className="td" style={{color:T.ok,fontWeight:600,fontSize:12}}>{s.prixVente>0?`${s.prixVente} €/${s.uniteVente}`:"—"}</td>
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
function Equipes({projets}) {
  const [equipes, setEquipes] = useState(initEquipes);
  const [modalMembre, setModalMembre] = useState(null);
  const {sorted, sortKey, sortDir, toggle} = useSorted(equipes,"nom");

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {modalMembre && <EquipeModal membre={modalMembre} onClose={()=>setModalMembre(null)}/>}
      <Card>
        <Stitle>Équipe & sous-traitants</Stitle>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["nom","Nom"],["role","Rôle"],["structure","Structure"],["lieu","Lieu"],["tarifHoraire","Tarif €/h"],["dispo","Disponibilité"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
            ))}
            <th className="th">Identifiant</th>
            <th className="th" style={{width:80}}></th>
          </tr></thead>
          <tbody>
            {sorted.map(e=>{
              const structBg  = e.structure==="sasu"?T.infoLight:T.btpLight;
              const structCol = e.structure==="sasu"?T.infoPrimary:T.btpPrimary;
              return (
                <tr key={e.id} className="rh" style={{cursor:"pointer"}} onClick={()=>setModalMembre(e)}>
                  <td className="td" style={{fontWeight:700,color:T.ink}}>{e.nom}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{e.role}</td>
                  <td className="td"><span className="pill" style={{background:structBg,color:structCol}}>{e.structure==="sasu"?"SASU":"BTP Associé"}</span></td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{e.lieu}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{e.tarifHoraire} €/h</td>
                  <td className="td">
                    <button onClick={ev=>{ev.stopPropagation();setEquipes(t=>t.map(x=>x.id===e.id?{...x,dispo:!x.dispo}:x));}}
                      className="pill" style={{background:e.dispo?T.okBg:T.dangerBg,color:e.dispo?T.ok:T.danger,cursor:"pointer",border:"none",fontFamily:"Syne,sans-serif"}}>
                      {e.dispo?"Disponible":"En mission"}
                    </button>
                  </td>
                  <td className="td" style={{fontSize:11,color:T.inkFaint,fontFamily:"monospace"}}>{e.siret||e.siren||"—"}</td>
                  <td className="td"><span style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.inkMuted}}>Fiche →</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <ChantiersMap projets={projets}/>

      <Card>
        <Stitle>Charge horaire par projet</Stitle>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={projets.filter(p=>p.heuresSaisies>0).map(p=>({nom:p.nom.substring(0,18)+(p.nom.length>18?"…":""),h:p.heuresSaisies,total:p.heures}))} margin={{top:0,right:0,left:-10,bottom:40}}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
            <XAxis dataKey="nom" tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} angle={-25} textAnchor="end" interval={0}/>
            <YAxis tick={{fontSize:11,fontFamily:"Syne",fill:T.inkMuted}} unit="h"/>
            <Tooltip contentStyle={{fontFamily:"Syne",fontSize:12}}/>
            <Legend wrapperStyle={{fontFamily:"Syne",fontSize:11,paddingTop:8}}/>
            <Bar dataKey="h" fill={T.infoPrimary} radius={[4,4,0,0]} name="Heures saisies"/>
            <Bar dataKey="total" fill={T.border} radius={[4,4,0,0]} name="Heures estimées"/>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
function ChantiersMap({projets}) {
  const mapRef = React.useRef(null);
  const mapInstance = React.useRef(null);
  const markersRef = React.useRef([]);

  React.useEffect(() => {
    // Charger CSS Leaflet
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    const loadL = () => new Promise(res => {
      if (window.L) { res(window.L); return; }
      const s = document.createElement('script');
      s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      s.onload = () => res(window.L);
      document.head.appendChild(s);
    });
    loadL().then(L => {
      if (!mapRef.current || mapInstance.current) return;
      const map = L.map(mapRef.current, { center:[48.5,7.0], zoom:8 });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:'© OpenStreetMap', maxZoom:18
      }).addTo(map);
      mapInstance.current = map;
      // Chantiers statiques
      chantiersMap.forEach(c => {
        const col = c.couleur==='green'?'#4A8A5A':c.couleur==='blue'?'#4A7A8A':'#A03030';
        const icon = L.divIcon({ html:`<div style="background:${col};width:12px;height:12px;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,.4)"></div>`, className:'', iconSize:[12,12], iconAnchor:[6,6] });
        L.marker([c.lat,c.lng],{icon}).addTo(map).bindPopup(`<b>${c.nom}</b><br/>${c.ville}`);
      });
      // Projets BTP
      (projets||[]).filter(p=>p.lat&&p.lng).forEach(p => {
        const col = p.statut==='En cours'?'#6B8A4A':p.statut==='Planifié'?'#4A7A8A':'#B8954A';
        const icon = L.divIcon({ html:`<div style="background:${col};width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,.4)"></div>`, className:'', iconSize:[14,14], iconAnchor:[7,7] });
        L.marker([p.lat,p.lng],{icon}).addTo(map).bindPopup(`<b>${p.nom}</b><br/>${p.adresse||''}<br/><span style="color:${col};font-weight:700">${p.statut}</span>`);
      });
    });
    return () => { if(mapInstance.current){mapInstance.current.remove();mapInstance.current=null;} markersRef.current=[]; };
  }, [projets]);

  return (
    <div>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
        {[["#6B8A4A","En cours"],["#4A7A8A","Planifié"],["#B8954A","À faire"],["#A03030","SAV"]].map(([col,label])=>(
          <span key={col} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:T.inkMuted}}>
            <span style={{width:10,height:10,borderRadius:"50%",background:col,display:"inline-block"}}/>
            {label}
          </span>
        ))}
      </div>
      <div ref={mapRef} style={{height:420,borderRadius:12,overflow:"hidden",border:`1px solid ${T.border}`}}/>
    </div>
  );
}

function MeteoWidget() {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [meteo, setMeteo] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    // Strasbourg / Grand Est — lat 48.57, lon 7.75
    fetch('https://api.open-meteo.com/v1/forecast?latitude=48.57&longitude=7.75&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max&current_weather=true&timezone=Europe%2FParis&forecast_days=7')
      .then(r => r.json())
      .then(data => {
        setMeteo(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const WMO_ICONS = {
    0:'☀️',1:'🌤️',2:'⛅',3:'☁️',
    45:'🌫️',48:'🌫️',
    51:'🌦️',53:'🌦️',55:'🌧️',
    61:'🌧️',63:'🌧️',65:'🌧️',
    71:'❄️',73:'❄️',75:'❄️',77:'🌨️',
    80:'🌦️',81:'🌧️',82:'⛈️',
    85:'❄️',86:'❄️',
    95:'⛈️',96:'⛈️',99:'⛈️',
  };
  const WMO_LABELS = {
    0:'Ensoleillé',1:'Peu nuageux',2:'Partiellement nuageux',3:'Couvert',
    45:'Brouillard',48:'Brouillard givrant',
    51:'Bruine légère',53:'Bruine',55:'Bruine forte',
    61:'Pluie légère',63:'Pluie',65:'Pluie forte',
    71:'Neige légère',73:'Neige',75:'Neige forte',77:'Grésil',
    80:'Averses légères',81:'Averses',82:'Averses fortes',
    95:'Orage',96:'Orage avec grêle',99:'Orage violent',
  };

  const fmt = (n) => n!==undefined&&n!==null ? Math.round(n) : '—';
  const fmtDay = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
  };

  // Évaluation pour chantier BTP
  const getBTPScore = (code, wind, precip) => {
    if (code >= 95 || precip > 10 || wind > 50) return {label:'⛔ Arrêt chantier', color:'#A03030'};
    if (code >= 61 || precip > 3 || wind > 35) return {label:'⚠️ Risqué', color:'#C07030'};
    if (code >= 51 || precip > 0.5) return {label:'🟡 Acceptable', color:'#B8954A'};
    return {label:'✅ Favorable', color:'#4A8A5A'};
  };

  if (loading) return (
    <Card><div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0"}}>
      <span style={{fontSize:24}}>🌤️</span>
      <p style={{fontSize:13,color:T.inkMuted}}>Chargement météo Grand Est…</p>
    </div></Card>
  );
  if (!meteo) return null;

  const cur = meteo.current_weather;
  const daily = meteo.daily;
  const curIcon = WMO_ICONS[cur?.weathercode] || '🌡️';
  const curLabel = WMO_LABELS[cur?.weathercode] || '';

  return (
    <Card>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16,flexWrap:"wrap",gap:12}}>
        <div>
          <Stitle style={{marginBottom:4}}>Météo BTP — Grand Est</Stitle>
          <p style={{fontSize:11,color:T.inkFaint}}>Strasbourg · Mise à jour automatique</p>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10,background:T.surfaceAlt,borderRadius:12,padding:"12px 18px"}}>
          <span style={{fontSize:36}}>{curIcon}</span>
          <div>
            <p style={{fontFamily:"'Playfair Display',serif",fontSize:28,color:T.ink,lineHeight:1}}>{fmt(cur?.temperature)}°C</p>
            <p style={{fontSize:12,color:T.inkMuted,marginTop:2}}>{curLabel}</p>
            <p style={{fontSize:11,color:T.inkFaint}}>Vent {fmt(cur?.windspeed)} km/h</p>
          </div>
        </div>
      </div>

      {/* Prévisions 7 jours */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(4,1fr)":isTablet?"repeat(4,1fr)":"repeat(7,1fr)",gap:8,marginBottom:16}}>
        {daily.time.slice(0,isMobile?4:7).map((day,i) => {
          const code = daily.weathercode[i];
          const score = getBTPScore(code, daily.windspeed_10m_max[i], daily.precipitation_sum[i]);
          return (
            <div key={day} style={{background:T.surfaceAlt,borderRadius:10,padding:"10px 8px",textAlign:"center",border:`1px solid ${T.border}`}}>
              <p style={{fontSize:10,fontWeight:700,color:T.inkFaint,marginBottom:4,textTransform:"capitalize"}}>{fmtDay(day)}</p>
              <span style={{fontSize:22}}>{WMO_ICONS[code]||'🌡️'}</span>
              <p style={{fontSize:12,fontWeight:700,color:T.ink,marginTop:4}}>{fmt(daily.temperature_2m_max[i])}°</p>
              <p style={{fontSize:10,color:T.inkMuted}}>{fmt(daily.temperature_2m_min[i])}°</p>
              {daily.precipitation_sum[i]>0&&<p style={{fontSize:9,color:T.infoPrimary,marginTop:2}}>{fmt(daily.precipitation_sum[i])}mm</p>}
              <p style={{fontSize:9,fontWeight:700,color:score.color,marginTop:4,lineHeight:1.3}}>{score.label}</p>
            </div>
          );
        })}
      </div>

      {/* Résumé BTP */}
      <div style={{background:T.surfaceAlt,borderRadius:10,padding:"12px 16px",borderLeft:`3px solid ${getBTPScore(daily.weathercode[0],daily.windspeed_10m_max[0],daily.precipitation_sum[0]).color}`}}>
        <p style={{fontSize:12,fontWeight:700,color:T.ink,marginBottom:4}}>
          Aujourd'hui : <span style={{color:getBTPScore(daily.weathercode[0],daily.windspeed_10m_max[0],daily.precipitation_sum[0]).color}}>
            {getBTPScore(daily.weathercode[0],daily.windspeed_10m_max[0],daily.precipitation_sum[0]).label}
          </span>
        </p>
        <p style={{fontSize:11,color:T.inkMuted}}>
          Précipitations {fmt(daily.precipitation_sum[0])}mm · Vent max {fmt(daily.windspeed_10m_max[0])} km/h
        </p>
      </div>
    </Card>
  );
}
function EquipesTab({projets}) {
  const [equipes, setEquipes] = useState(initEquipes);
  const [modalMembre, setModalMembre] = useState(null);
  const {sorted, sortKey, sortDir, toggle} = useSorted(equipes,"nom");
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {modalMembre && <EquipeModal membre={modalMembre} onClose={()=>setModalMembre(null)}/>}
      <Card>
        <Stitle>Équipe & sous-traitants</Stitle>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["nom","Nom"],["role","Rôle"],["structure","Structure"],["lieu","Lieu"],["tarifHoraire","Tarif €/h"],["dispo","Disponibilité"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
            ))}
            <th className="th">Identifiant</th>
            <th className="th" style={{width:80}}></th>
          </tr></thead>
          <tbody>
            {sorted.map(e=>{
              const structBg  = e.structure==="sasu"?T.infoLight:T.btpLight;
              const structCol = e.structure==="sasu"?T.infoPrimary:T.btpPrimary;
              return (
                <tr key={e.id} className="rh" style={{cursor:"pointer"}} onClick={()=>setModalMembre(e)}>
                  <td className="td" style={{fontWeight:700,color:T.ink}}>{e.nom}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{e.role}</td>
                  <td className="td"><span className="pill" style={{background:structBg,color:structCol}}>{e.structure==="sasu"?"SASU":"BTP Associé"}</span></td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{e.lieu}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{e.tarifHoraire} €/h</td>
                  <td className="td">
                    <button onClick={ev=>{ev.stopPropagation();setEquipes(t=>t.map(x=>x.id===e.id?{...x,dispo:!x.dispo}:x));}}
                      className="pill" style={{background:e.dispo?T.okBg:T.dangerBg,color:e.dispo?T.ok:T.danger,cursor:"pointer",border:"none",fontFamily:"Syne,sans-serif"}}>
                      {e.dispo?"Disponible":"En mission"}
                    </button>
                  </td>
                  <td className="td" style={{fontSize:11,color:T.inkFaint,fontFamily:"monospace"}}>{e.siret||e.siren||"—"}</td>
                  <td className="td"><span style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.inkMuted}}>Fiche →</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <ChantiersMap projets={projets}/>
      <Card>
        <Stitle>Charge horaire par projet</Stitle>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={projets.filter(p=>p.heuresSaisies>0).map(p=>({nom:p.nom.substring(0,18)+(p.nom.length>18?"…":""),h:p.heuresSaisies,total:p.heures}))} margin={{top:0,right:0,left:-10,bottom:40}}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
            <XAxis dataKey="nom" tick={{fontSize:10,fontFamily:"Syne",fill:T.inkMuted}} angle={-25} textAnchor="end" interval={0}/>
            <YAxis tick={{fontSize:11,fontFamily:"Syne",fill:T.inkMuted}} unit="h"/>
            <Tooltip contentStyle={{fontFamily:"Syne",fontSize:12}}/>
            <Legend wrapperStyle={{fontFamily:"Syne",fontSize:11,paddingTop:8}}/>
            <Bar dataKey="h" fill={T.infoPrimary} radius={[4,4,0,0]} name="Heures saisies"/>
            <Bar dataKey="total" fill={T.border} radius={[4,4,0,0]} name="Heures estimées"/>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
function PoseurTab({projets, setProjets, clients}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [poseurActif, setPoseurActif] = useState(null);
  const btpActifs = projets.filter(p=>p.pole==="btp"&&p.statut!=="Terminé");

  // Vue liste des poseurs (votre vue gérant)
  if (!poseurActif) return (
  <div style={{display:"flex",flexDirection:"column",gap:20}}>
    <div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:14,padding:"20px 24px",borderLeft:`4px solid ${T.infoPrimary}`}}>
      <p style={{fontSize:13,color:T.inkMuted,lineHeight:1.7}}>
        <strong style={{color:T.ink}}>Gestion des accès poseur.</strong> Chaque équipe de pose dispose d'un token unique qui leur donne accès à leur mini-dashboard personnel (chantiers assignés, fiches PDF, CA et SAV). Cliquez sur une équipe pour simuler leur vue.
      </p>
    </div>

    <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:16}}>
      {initPoseurs.map(p=>{
        const chantiersPoseur = btpActifs.filter(pr=>p.chantiers.includes(pr.id));
        return (
          <div key={p.id} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:14,padding:"22px",borderTop:`3px solid ${p.couleur}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
              <div style={{display:"flex",gap:12,alignItems:"center"}}>
                <div style={{width:44,height:44,borderRadius:"50%",background:p.couleur,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:15,fontFamily:"Syne,sans-serif",flexShrink:0}}>
                  {p.avatar}
                </div>
                <div>
                  <p style={{fontWeight:700,fontSize:14,color:T.ink}}>{p.nom}</p>
                  <p style={{fontSize:11,color:T.inkMuted,marginTop:2}}>{p.email}</p>
                  <p style={{fontSize:11,color:T.inkMuted}}>{p.tel}</p>
                </div>
              </div>
              <div style={{background:T.surfaceAlt,borderRadius:8,padding:"6px 10px",textAlign:"right"}}>
                <p style={{fontSize:9,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint}}>Token</p>
                <p style={{fontFamily:"monospace",fontSize:12,fontWeight:700,color:T.gold}}>{p.token}</p>
              </div>
            </div>

            {/* Stats */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,marginBottom:16}}>
              {[
                ["Chantiers réalisés",p.stats.chantiersFaits,""],
                ["CA généré",fmt(p.stats.caGenere),""],
                ["SAV ouverts",p.stats.savOuverts, p.stats.savOuverts>0?T.danger:T.ok],
                ["Note moy.",`${p.stats.noteMoyenne}/5`,""],
              ].map(([l,v,accent])=>(
                <div key={l} style={{background:T.surfaceAlt,borderRadius:8,padding:"8px 10px",textAlign:"center"}}>
                  <p style={{fontSize:9,color:T.inkFaint,fontWeight:700,textTransform:"uppercase",letterSpacing:".05em",marginBottom:3}}>{l}</p>
                  <p style={{fontSize:14,fontWeight:700,color:accent||T.ink,fontFamily:"'Playfair Display',serif"}}>{v}</p>
                </div>
              ))}
            </div>

            {/* Chantiers assignés */}
            <p style={{fontSize:10,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint,marginBottom:8}}>Chantiers assignés ({chantiersPoseur.length})</p>
            {chantiersPoseur.length===0 ? (
              <p style={{fontSize:12,color:T.inkFaint,fontStyle:"italic"}}>Aucun chantier actif.</p>
            ) : chantiersPoseur.map(pr=>{
              const cl = clients.find(c=>c.id===pr.client);
              return (
                <div key={pr.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 10px",background:pr.sav?T.dangerBg:T.surfaceAlt,borderRadius:8,marginBottom:6,border:`1px solid ${pr.sav?T.danger:T.border}`}}>
                  <div>
                    <p style={{fontSize:12,fontWeight:700,color:T.ink}}>{pr.nom}</p>
                    <p style={{fontSize:11,color:T.inkMuted}}>{cl?.nom}  {fmtDate(pr.date)}</p>
                  </div>
                  <button onClick={()=>genererFicheChantier(pr,cl)}
                    style={{background:T.ink,color:T.goldLight,border:"none",borderRadius:6,padding:"4px 10px",cursor:"pointer",fontSize:11,fontFamily:"Syne,sans-serif",fontWeight:600,flexShrink:0}}>
                    ⬇ Fiche
                  </button>
                </div>
              );
            })}

            <button onClick={()=>setPoseurActif(p)}
              style={{width:"100%",marginTop:14,background:p.couleur,color:"#fff",border:"none",borderRadius:8,padding:"9px 0",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              👁 Simuler la vue poseur →
            </button>
          </div>
        );
      })}
    </div>
  </div>
  );

  // ── Mini-dashboard poseur (vue simulée) ──
  const p = poseurActif;
  const chantiersPoseur = btpActifs.filter(pr=>p.chantiers.includes(pr.id));

  return (
  <div style={{display:"flex",flexDirection:"column",gap:16}}>
    {/* Bandeau "mode poseur" */}
    <div style={{background:T.ink,borderRadius:12,padding:"14px 20px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div style={{display:"flex",gap:10,alignItems:"center"}}>
        <div style={{width:36,height:36,borderRadius:"50%",background:p.couleur,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:13}}>{p.avatar}</div>
        <div>
          <p style={{color:T.goldLight,fontWeight:700,fontSize:14}}>{p.nom}</p>
          <p style={{color:T.inkFaint,fontSize:11,marginTop:1}}>Vue poseur  Token : {p.token}</p>
        </div>
      </div>
      <button onClick={()=>setPoseurActif(null)}
        style={{background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.2)",borderRadius:8,padding:"7px 14px",cursor:"pointer",color:"#fff",fontSize:12,fontFamily:"Syne,sans-serif"}}>
        ← Retour gérant
      </button>
    </div>

    {/* KPIs poseur */}
    <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:12}}>
      <KpiCard label="Chantiers réalisés" value={p.stats.chantiersFaits} sub="Depuis le début" accent={p.couleur}/>
      <KpiCard label="CA généré" value={fmt(p.stats.caGenere)} sub="Tous chantiers" accent={T.gold}/>
      <KpiCard label="SAV ouverts" value={p.stats.savOuverts} sub="Interventions en cours" accent={p.stats.savOuverts>0?T.danger:T.ok}/>
      <KpiCard label="Note moyenne" value={`${p.stats.noteMoyenne}/5`} sub="Satisfaction client" accent={T.ok}/>
    </div>

    {/* Liste chantiers à faire */}
    <Card>
      <Stitle>Mes chantiers à réaliser</Stitle>
      {chantiersPoseur.length===0 ? (
        <div style={{textAlign:"center",padding:"32px 0",color:T.inkFaint}}>
          <p style={{fontSize:28}}>✅</p>
          <p style={{fontSize:14,marginTop:8}}>Aucun chantier en cours. Bien joué !</p>
        </div>
      ) : chantiersPoseur.map(pr=>{
        const cl = clients.find(c=>c.id===pr.client);
        const jours = Math.ceil((new Date(pr.date)-new Date())/86400000);
        return (
          <div key={pr.id} style={{background:T.surfaceAlt,borderRadius:12,padding:"16px 18px",marginBottom:12,border:`1px solid ${pr.sav?T.danger:T.border}`,borderLeft:`4px solid ${pr.dateConfirmee?T.ok:T.warn}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
              <div>
                <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:4}}>
                  {pr.sav && <span className="pill" style={{background:T.dangerBg,color:T.danger}}>⚠ SAV</span>}
                  {pr.dateConfirmee && <span className="pill" style={{background:T.okBg,color:T.ok}}>✓ Date confirmée</span>}
                </div>
                <p style={{fontWeight:700,fontSize:15,color:T.ink}}>{pr.nom}</p>
                <p style={{fontSize:12,color:T.inkMuted,marginTop:3}}>{cl?.nom}</p>
              </div>
              <div style={{textAlign:"right"}}>
                <p style={{fontSize:12,fontWeight:700,color:jours<=7?T.danger:jours<=14?T.warn:T.ok}}>
                  {jours>0?`J-${jours}`:"Aujourd'hui"}
                </p>
                <p style={{fontSize:11,color:T.inkFaint,marginTop:2}}>{fmtDate(pr.date)}</p>
              </div>
            </div>

            <div style={{background:T.surface,borderRadius:8,padding:"10px 12px",marginBottom:12}}>
              <p style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".06em",color:T.inkFaint,marginBottom:4}}>Adresse d'intervention</p>
              <p style={{fontSize:13,fontWeight:600,color:T.ink}}>{pr.adresse||"Non renseignée"}</p>
            </div>

            <div style={{background:T.surface,borderRadius:8,padding:"10px 12px",marginBottom:12}}>
              <p style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".06em",color:T.inkFaint,marginBottom:4}}>Description des travaux</p>
              <p style={{fontSize:12,color:T.inkMuted,lineHeight:1.6}}>{pr.desc}</p>
            </div>

            <ProgressBar pct={pr.avancement} color={pr.avancement===100?T.ok:p.couleur}/>
            <p style={{fontSize:10,color:T.inkFaint,marginTop:4}}>{pr.avancement}% réalisé</p>

            <div style={{display:"flex",gap:8,marginTop:12}}>
              <button onClick={()=>genererFicheChantier(pr,cl)}
                style={{flex:1,background:T.ink,color:T.goldLight,border:"none",borderRadius:8,padding:"9px 0",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
                ⬇ Télécharger la fiche PDF
              </button>
              <button
                style={{flex:1,background:pr.dateConfirmee?T.okBg:T.surfaceAlt,border:`1px solid ${pr.dateConfirmee?T.ok:T.border}`,borderRadius:8,padding:"9px 0",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:600,color:pr.dateConfirmee?T.ok:T.inkMuted}}>
                {pr.dateConfirmee?"✓ Présence confirmée":"Confirmer ma présence"}
              </button>
            </div>
          </div>
        );
      })}
    </Card>
  </div>
  );
} // end PoseurTab
function PagePose({projets, setProjets, clients}) {
  const [tab, setTab] = useState("chef");

  const TabBtn = ({id, label}) => (
    <button onClick={()=>setTab(id)} style={{
      background:"none", border:"none", cursor:"pointer", padding:"9px 18px",
      fontSize:13, fontFamily:"Syne,sans-serif", fontWeight:tab===id?700:400,
      color:tab===id?T.btpPrimary:T.inkMuted,
      borderBottom:tab===id?`2px solid ${T.btpPrimary}`:"2px solid transparent", marginBottom:-1,
    }}>{label}</button>
  );

  // ── Onglet Équipe (ex-Equipes component) ──

  // ── Onglet Poseurs ──

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{borderBottom:`1px solid ${T.border}`,display:"flex",gap:2}}>
        <TabBtn id="chef"  label="🔧 Accès poseur"/>
        <TabBtn id="equipes" label="👥 Équipe & sous-traitants"/>
      </div>
      {tab==="chef"  && <PoseurTab projets={projets} setProjets={setProjets} clients={clients}/>}
      {tab==="equipes" && <EquipesTab projets={projets}/>}
    </div>
  );
}
function PageBTP({projets, setProjets, clients, onArchiver, onCreateProjet, onSaveStatut, onSaveAvancement}) {
  const isMobile = useMobile();
  const [tab, setTab] = React.useState("projets");
  const btpProjets = (projets||[]).filter(p=>p.pole==="btp");
  const TabB = ({id,label}) => (
    <button onClick={()=>setTab(id)} style={{background:"none",border:"none",cursor:"pointer",padding:"9px 18px",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:tab===id?700:400,color:tab===id?T.btpPrimary:T.inkMuted,borderBottom:tab===id?"2px solid "+T.btpPrimary:"2px solid transparent",marginBottom:-1}}>
      {label}
    </button>
  );
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{borderBottom:"1px solid "+T.border,display:"flex",gap:2,alignItems:"center"}}>
        <TabB id="projets" label="⬡ Projets BTP"/>
        <TabB id="carte"   label="📍 Carte chantiers"/>
        <TabB id="pose"    label="👷 Pose & Équipes"/>
        <button onClick={onCreateProjet} style={{marginLeft:"auto",background:T.btpPrimary,color:"#fff",border:"none",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700,marginBottom:2}}>✚ Nouveau chantier</button>
      </div>
      {tab==="projets"&&(
        <>
        <MeteoWidget/>
        <Card>
          <Stitle>Projets BTP ({btpProjets.length})</Stitle>
          <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>{["Chantier","Client","Statut","Avancement","Échéance",""].map(h=><th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>
              {btpProjets.map(p=>{
                const cl=(clients||[]).find(c=>c.id===p.client);
                const jours=p.date?Math.ceil((new Date(p.date)-new Date())/86400000):null;
                return <tr key={p.id} className="rh">
                  <td className="td"><p style={{fontWeight:700,color:T.ink}}>{p.nom}</p>{p.adresse&&<p style={{fontSize:11,color:T.inkFaint}}>{p.adresse}</p>}</td>
                  <td className="td" style={{fontSize:12,color:T.inkMuted}}>{cl?.nom||"—"}</td>
                  <td className="td">
                    <select value={p.statut} onChange={e=>{const v=e.target.value;setProjets(ps=>ps.map(x=>x.id===p.id?{...x,statut:v}:x));if(onSaveStatut)onSaveStatut(p.id,v);}} className="sel" style={{padding:"4px 8px",fontSize:11}}>
                      {["À faire","Planifié","En cours","Terminé"].map(s=><option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="td" style={{minWidth:120}}>
                    <input type="range" min={0} max={100} value={p.avancement||0} onChange={e=>{const v=Number(e.target.value);setProjets(ps=>ps.map(x=>x.id===p.id?{...x,avancement:v}:x));if(onSaveAvancement)onSaveAvancement(p.id,v);}} style={{width:"100%",accentColor:T.btpPrimary}}/>
                    <span style={{fontSize:10,color:T.inkFaint}}>{p.avancement||0}%</span>
                  </td>
                  <td className="td" style={{fontSize:12,color:jours&&jours<=7?T.danger:T.inkMuted}}>{p.date||"—"}{jours!==null&&<span style={{marginLeft:4,fontSize:10}}>(J{jours>=0?"-":"+"+Math.abs(jours)}{jours>=0?jours:""})</span>}</td>
                  <td className="td">
                    {p.statut==="Terminé"&&<button onClick={()=>onArchiver&&onArchiver(p)} style={{background:T.surfaceAlt,border:"1px solid "+T.border,borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:11,color:T.inkMuted}}>Archiver</button>}
                  </td>
                </tr>;
              })}
              {btpProjets.length===0&&<tr><td colSpan={6} style={{textAlign:"center",padding:"24px",color:T.inkFaint}}>Aucun projet BTP. <button onClick={onCreateProjet} style={{color:T.btpPrimary,background:"none",border:"none",cursor:"pointer",fontWeight:700}}>✚ Créer</button></td></tr>}
            </tbody>
          </table>
        </Card>
        </>
      )}
      {tab==="carte"&&<ChantiersMap projets={btpProjets}/>}
      {tab==="pose"&&<PagePose projets={projets} setProjets={setProjets} clients={clients}/>}
    </div>
  );
}

export { PageBTP, PagePose, ChantiersMap, MeteoWidget };
