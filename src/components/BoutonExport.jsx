import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { fmt, fmtDate, exportCSV } from "../utils.jsx";

function BoutonExportCSV({data, filename, headers, label}) {
  return (
    <button onClick={()=>exportCSV(data,filename,headers)}
      style={{background:"#217346",color:"#fff",border:"none",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700,display:"flex",alignItems:"center",gap:6}}>
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="1" width="14" height="14" rx="2"/><line x1="5" y1="1" x2="5" y2="15"/><line x1="11" y1="1" x2="11" y2="15"/><line x1="1" y1="6" x2="15" y2="6"/><line x1="1" y1="11" x2="15" y2="11"/></svg>
      {label||"Export Excel"}
    </button>
  );
}

function genererRapportMensuel(projets, factures, commandes3d, archives, mois, annee) {
  const nomMois = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"][mois];

  // Filtrer données du mois
  const projsMois  = projets.filter(p=>{ const d=new Date(p.date||p.datedemande||""); return d.getMonth()===mois&&d.getFullYear()===annee; });
  const factsMois  = factures.filter(f=>{ const d=new Date(f.dateEmission||f.date_emise||""); return d.getMonth()===mois&&d.getFullYear()===annee; });
  const cmd3dMois  = commandes3d.filter(c=>{ const d=new Date(c.date||c.datedemande||""); return d.getMonth()===mois&&d.getFullYear()===annee; });
  const archMois   = archives.filter(a=>{ const d=new Date(a.dateFin||""); return d.getMonth()===mois&&d.getFullYear()===annee; });

  const caFacture  = factsMois.reduce((s,f)=>s+f.montant,0);
  const caEncaisse = factsMois.filter(f=>f.statut==="Payée").reduce((s,f)=>s+f.montant,0);
  const caCmd3d    = cmd3dMois.reduce((s,c)=>s+c.montant,0);
  const benef3d    = cmd3dMois.reduce((s,c)=>s+( c.benefice||0),0);
  const hTravail   = projsMois.reduce((s,p)=>s+(p.heuresSaisies||0),0);
  const projTermin = archMois.length;

  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"/>
<title>Rapport ${nomMois} ${annee} — Empire Pilotage</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Syne:wght@400;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Syne,sans-serif;color:#1E1A17;background:#fff;font-size:13px}
.page{padding:48px;max-width:900px;margin:0 auto}
.header{background:#1E1A17;border-radius:12px;padding:28px 32px;margin-bottom:32px;display:flex;justify-content:space-between;align-items:flex-end}
.h-left h1{font-family:"Playfair Display",serif;font-size:32px;color:#B8954A;font-weight:400}
.h-left p{font-size:13px;color:#9B9088;margin-top:6px}
.h-right{text-align:right;font-size:12px;color:#6B6259;line-height:1.9}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:32px}
.kpi{background:#F0EBE3;border-radius:10px;padding:18px 20px;border-left:4px solid #B8954A}
.kpi-val{font-family:"Playfair Display",serif;font-size:26px;color:#B8954A;font-weight:400}
.kpi-lab{font-size:10px;font-weight:700;color:#9B9088;text-transform:uppercase;letter-spacing:.1em;margin-top:4px}
.kpi-sub{font-size:11px;color:#9B9088;margin-top:2px}
.section{margin-bottom:28px}
.s-title{font-size:10px;font-weight:700;color:#9B9088;text-transform:uppercase;letter-spacing:.12em;margin-bottom:14px;padding-bottom:8px;border-bottom:2px solid #F0EBE3}
table{width:100%;border-collapse:collapse;margin-bottom:8px}
thead tr{background:#1E1A17}
thead th{color:#F5EDDA;padding:9px 12px;text-align:left;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
tbody tr:nth-child(even){background:#FAF7F4}
td{padding:9px 12px;font-size:12px;border-bottom:1px solid #ECE6DF}
.pole{display:inline-block;padding:2px 10px;border-radius:10px;font-size:10px;font-weight:700}
.bande{height:3px;background:linear-gradient(90deg,#B8954A,#8A6E30,#B8954A);margin-bottom:28px;border-radius:2px}
.footer{padding-top:16px;border-top:1px solid #ECE6DF;display:flex;justify-content:space-between;font-size:10px;color:#9B9088}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{padding:24px}}
</style></head><body><div class="page">

<div class="header">
  <div class="h-left">
    <h1>Rapport Mensuel</h1>
    <p>${nomMois} ${annee}  Empire Pilotage</p>
  </div>
  <div class="h-right">
    Généré le ${new Date().toLocaleDateString("fr-FR")}<br/>
    SASU Infographie / BTP Associé<br/>
    Grand Est, France
  </div>
</div>
<div class="bande"></div>

<div class="kpis">
  <div class="kpi"><div class="kpi-val">${caFacture.toLocaleString("fr-FR")} €</div><div class="kpi-lab">CA facturé</div><div class="kpi-sub">${factsMois.length} factures émises</div></div>
  <div class="kpi"><div class="kpi-val">${caEncaisse.toLocaleString("fr-FR")} €</div><div class="kpi-lab">CA encaissé</div><div class="kpi-sub">${factsMois.filter(f=>f.statut==="Payée").length} factures payées</div></div>
  <div class="kpi"><div class="kpi-val">${projTermin}</div><div class="kpi-lab">Projets livrés</div><div class="kpi-sub">${hTravail}h de travail saisies</div></div>
  <div class="kpi"><div class="kpi-val">${caCmd3d.toLocaleString("fr-FR")} €</div><div class="kpi-lab">CA Impression 3D</div><div class="kpi-sub">Bénéfice : ${benef3d.toLocaleString("fr-FR")} €</div></div>
  <div class="kpi"><div class="kpi-val">${projsMois.length}</div><div class="kpi-lab">Projets actifs</div><div class="kpi-sub">Sur le mois</div></div>
  <div class="kpi"><div class="kpi-val">${factsMois.filter(f=>f.statut==="En retard").length}</div><div class="kpi-lab">Factures en retard</div><div class="kpi-sub">${factsMois.filter(f=>f.statut==="En retard").reduce((s,f)=>s+f.montant,0).toLocaleString("fr-FR")} € en attente</div></div>
</div>

${factsMois.length>0?`
<div class="section">
  <div class="s-title">Factures du mois</div>
  <table>
    <thead><tr><th>Réf</th><th>Pôle</th><th>Description</th><th>Montant</th><th>Statut</th></tr></thead>
    <tbody>
      ${factsMois.map(f=>`<tr>
        <td style="font-weight:700;color:#B8954A">${f.id}</td>
        <td>${f.pole}</td>
        <td style="color:#6B6259">${f.desc||f.description||"—"}</td>
        <td style="font-weight:700">${f.montant.toLocaleString("fr-FR")} €</td>
        <td><span style="color:${f.statut==="Payée"?"#4F8A5F":f.statut==="En retard"?"#A03030":"#B87C30"};font-weight:700">${f.statut}</span></td>
      </tr>`).join("")}
    </tbody>
  </table>
</div>`:""}

${projsMois.length>0?`
<div class="section">
  <div class="s-title">Projets actifs ce mois</div>
  <table>
    <thead><tr><th>Projet</th><th>Pôle</th><th>Statut</th><th>Avancement</th><th>Montant</th></tr></thead>
    <tbody>
      ${projsMois.map(p=>`<tr>
        <td style="font-weight:700">${p.nom}</td>
        <td>${p.pole}</td>
        <td>${p.statut}</td>
        <td>${p.avancement}%</td>
        <td style="font-weight:700;color:#B8954A">${(p.montant||0).toLocaleString("fr-FR")} €</td>
      </tr>`).join("")}
    </tbody>
  </table>
</div>`:""}

${cmd3dMois.length>0?`
<div class="section">
  <div class="s-title">Commandes impression 3D</div>
  <table>
    <thead><tr><th>Réf</th><th>Service</th><th>Statut</th><th>Montant</th><th>Bénéfice</th></tr></thead>
    <tbody>
      ${cmd3dMois.map(c=>`<tr>
        <td style="font-family:monospace;font-size:11px;color:#9B9088">${c.id}</td>
        <td>${c.service||c.desc||"—"}</td>
        <td>${c.statut}</td>
        <td style="font-weight:700">${c.montant.toLocaleString("fr-FR")} €</td>
        <td style="color:#4F8A5F;font-weight:700">${(c.benefice||0).toLocaleString("fr-FR")} €</td>
      </tr>`).join("")}
    </tbody>
  </table>
</div>`:""}

<div class="footer">
  <div>Empire Pilotage  Rapport ${nomMois} ${annee}</div>
  <div>Document confidentiel  Usage interne</div>
</div>
</div></body></html>`;

  const w = window.open("","_blank");
  if(w){w.document.write(html);w.document.close();setTimeout(()=>w.print(),600);}
}

function BoutonRapportMensuel({projets, factures, commandes3d, archives}) {
  const [open, setOpen] = useState(false);
  const today = new Date();
  const [mois, setMois]   = useState(today.getMonth());
  const [annee, setAnnee] = useState(today.getFullYear());
  const MOIS = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];

  if (!open) return (
    <button onClick={()=>setOpen(true)}
      style={{background:T.dangerBg,border:`1px solid ${T.danger}`,color:T.danger,borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700,display:"flex",alignItems:"center",gap:6}}>
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 1h6l3 3v10a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><line x1="5" y1="7" x2="11" y2="7"/><line x1="5" y1="9.5" x2="11" y2="9.5"/></svg>
      Rapport mensuel
    </button>
  );
  return (
    <div style={{display:"flex",gap:8,alignItems:"center",background:T.surfaceAlt,borderRadius:10,padding:"6px 12px",border:`1px solid ${T.border}`}}>
      <select value={mois} onChange={e=>setMois(Number(e.target.value))} className="sel" style={{padding:"4px 8px",fontSize:12}}>
        {MOIS.map((m,i)=><option key={i} value={i}>{m}</option>)}
      </select>
      <input type="number" value={annee} onChange={e=>setAnnee(Number(e.target.value))} style={{width:70,padding:"4px 8px",fontSize:12,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:6,background:T.surface,color:T.ink,outline:"none"}}/>
      <button onClick={()=>{genererRapportMensuel(projets,factures,commandes3d,archives,mois,annee);setOpen(false);}}
        style={{background:T.danger,color:"#fff",border:"none",borderRadius:7,padding:"5px 12px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
        Générer PDF
      </button>
      <button onClick={()=>setOpen(false)} style={{background:"none",border:"none",cursor:"pointer",color:T.inkFaint,fontSize:16}}>✕</button>
    </div>
  );
}

function BoutonExportComptable({factures, projets, commandes3d}) {
  return (
    <button onClick={()=>exportComptable(factures,projets,commandes3d)}
      style={{background:"#1A3A6A",color:"#fff",border:"none",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700,display:"flex",alignItems:"center",gap:6}}>
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 14h12M8 2v9M4 7l4 4 4-4"/></svg>
      Export comptable
    </button>
  );
}

export { BoutonExportCSV, BoutonRapportMensuel, BoutonExportComptable };
