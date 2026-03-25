import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { fmtDate, useMobile, useTablet } from "../utils.jsx";
import { Card, Stitle } from "../components/UI.jsx";

function PageCalendrier({projets, factures}) {
  const today = new Date();
  const [mois, setMois] = React.useState(today.getMonth());
  const [annee, setAnnee] = React.useState(today.getFullYear());
  const MOIS = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
  const JOURS = ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];
  const premier = new Date(annee, mois, 1);
  const nbJours = new Date(annee, mois+1, 0).getDate();
  const debutSem = (premier.getDay()+6)%7;
  const fmtDate = (d) => { const dt=new Date(d); return isNaN(dt)?null:dt.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}); };
  const evenements = [
    ...( projets||[]).filter(p=>p.date).map(p=>({date:p.date,label:p.nom,color:p.pole==="btp"?T.btpPrimary:p.pole==="print3d"?T.print3dPrimary:T.infoPrimary})),
    ...(factures||[]).filter(f=>f.dateEcheance||f.echeance).map(f=>({date:f.dateEcheance||f.echeance,label:"Facture "+f.id,color:f.statut==="En retard"?T.danger:T.warn})),
  ];
  const getEvents = (d) => {
    const ds = annee+"-"+String(mois+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
    return evenements.filter(e=>e.date===ds);
  };
  const cells = [];
  for(let i=0;i<debutSem;i++) cells.push(null);
  for(let d=1;d<=nbJours;d++) cells.push(d);
  while(cells.length%7!==0) cells.push(null);
  const isToday = (d) => d===today.getDate()&&mois===today.getMonth()&&annee===today.getFullYear();
  const prochains = evenements.filter(e=>{const d=new Date(e.date);const diff=(d-today)/86400000;return diff>=0&&diff<=30;}).sort((a,b)=>new Date(a.date)-new Date(b.date));
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <button onClick={()=>{if(mois===0){setMois(11);setAnnee(a=>a-1);}else setMois(m=>m-1);}} style={{background:T.surfaceAlt,border:"1px solid "+T.border,borderRadius:8,padding:"6px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:13,color:T.inkMuted}}>←</button>
          <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:T.ink,fontWeight:400}}>{MOIS[mois]} {annee}</h2>
          <button onClick={()=>{if(mois===11){setMois(0);setAnnee(a=>a+1);}else setMois(m=>m+1);}} style={{background:T.surfaceAlt,border:"1px solid "+T.border,borderRadius:8,padding:"6px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:13,color:T.inkMuted}}>→</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4,marginBottom:4}}>
          {JOURS.map(j=><div key={j} style={{textAlign:"center",fontSize:11,fontWeight:700,color:T.inkFaint,padding:"4px 0",textTransform:"uppercase",letterSpacing:".06em"}}>{j}</div>)}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4}}>
          {cells.map((d,i)=>{
            if(!d) return <div key={i}/>;
            const evs = getEvents(d);
            return (
              <div key={i} style={{minHeight:72,borderRadius:8,padding:"5px 7px",background:isToday(d)?T.goldLight:T.surfaceAlt,border:"1px solid "+(isToday(d)?T.gold:T.border)}}>
                <span style={{fontSize:12,fontWeight:isToday(d)?700:400,color:isToday(d)?T.gold:T.inkMuted}}>{d}</span>
                <div style={{display:"flex",flexDirection:"column",gap:2,marginTop:3}}>
                  {evs.slice(0,2).map((ev,ei)=><div key={ei} style={{fontSize:9,background:ev.color,color:"#fff",borderRadius:3,padding:"1px 4px",fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}} title={ev.label}>{ev.label}</div>)}
                  {evs.length>2&&<div style={{fontSize:9,color:T.inkFaint}}>+{evs.length-2}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      {prochains.length>0&&<Card>
        <Stitle>Prochaines échéances — 30 jours</Stitle>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {prochains.map((ev,i)=>{
            const jours=Math.ceil((new Date(ev.date)-today)/86400000);
            return <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"8px 12px",background:T.surfaceAlt,borderRadius:8,border:"1px solid "+T.border}}>
              <div style={{width:36,height:36,borderRadius:8,background:ev.color,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11,fontWeight:700,flexShrink:0}}>J-{jours}</div>
              <div><p style={{fontSize:13,fontWeight:700,color:T.ink}}>{ev.label}</p><p style={{fontSize:11,color:T.inkMuted}}>{fmtDate(ev.date)}</p></div>
            </div>;
          })}
        </div>
      </Card>}
    </div>
  );
}

export default PageCalendrier;
