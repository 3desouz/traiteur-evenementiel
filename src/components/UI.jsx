import React, { useState, useEffect, useMemo, useRef } from "react";
import { T, ThemeCtx } from "../theme.js";
import { POLES } from "../data.js";

const Card = ({children, style}) => <div className="card" style={style}>{children}</div>;

// Wrapper tableau — scroll horizontal sur mobile, min-width garanti
const ScrollTable = ({children, minWidth}) => (
  <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch",width:"100%"}}>
    <table style={{minWidth:minWidth||640,width:"100%",borderCollapse:"collapse"}}>
      {children}
    </table>
  </div>
);

// Carte mobile pour remplacer une ligne de tableau
function MobileCard({onClick, children, accentColor}) {
  return (
    <div className="mobile-card" onClick={onClick}
      style={{borderLeft:`3px solid ${accentColor||T.gold}`}}>
      {children}
    </div>
  );
}

// Ligne dans une carte mobile
function McRow({label, value, right, valueStyle}) {
  return (
    <div className="mc-row">
      <div>
        {label && <div className="mc-label">{label}</div>}
        <div className="mc-val" style={valueStyle}>{value}</div>
      </div>
      {right && <div style={{textAlign:"right",flexShrink:0}}>{right}</div>}
    </div>
  );
}

const Stitle = ({children, style}) => <h2 className="stitle" style={style}>{children}</h2>;

const PoleBadge = ({pole}) => {
  const p = POLES[pole] || POLES.info;
  return <span className="pill" style={{background:p.bg,color:p.color}}>{p.icon} {p.label}</span>;
};

const StatutBadge = ({statut}) => {
  const m = {
    "En cours":           [T.warnBg,   T.warn],
    "À faire":            [T.surfaceAlt,T.inkMuted],
    "Planifié":           [T.infoLight, T.infoPrimary],
    "Terminé":            [T.okBg,     T.ok],
    "Payée":              [T.okBg,     T.ok],
    "En attente":         [T.warnBg,   T.warn],
    "En retard":          [T.dangerBg, T.danger],
    "Validé":             [T.okBg,     T.ok],
    "Livré":              [T.okBg,     T.ok],
    "En production":      [T.warnBg,   T.warn],
    "Devis envoyé":       [T.surfaceAlt,T.inkMuted],
    "En attente paiement":[T.dangerBg, T.danger],
  };
  const [bg,col] = m[statut] || [T.surfaceAlt,T.inkMuted];
  return <span className="pill" style={{background:bg,color:col}}>{statut}</span>;
};

const SortTh = ({label, col, sortKey, sortDir, toggle}) => (
  <th className="th" onClick={()=>toggle(col)}>
    {label} <span style={{opacity:sortKey===col?1:.25}}>{sortKey===col?(sortDir==="asc"?"↑":"↓"):"↕"}</span>
  </th>
);

const ProgressBar = ({pct, color}) => (
  <div style={{display:"flex",gap:5,alignItems:"center"}}>
    <div style={{flex:1,height:6,background:T.border,borderRadius:3,overflow:"hidden"}}>
      <div style={{height:"100%",width:`${Math.min(100,pct)}%`,background:color||T.gold,borderRadius:3}}/>
    </div>
    <span style={{fontSize:10,color:T.inkFaint,width:26}}>{pct}%</span>
  </div>
);

function Modal({onClose, children, wide}) {
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(30,26,23,.55)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:24,backdropFilter:"blur(2px)"}}>
      <div onClick={e=>e.stopPropagation()} style={{background:T.surface,borderRadius:18,padding:32,maxWidth:wide?820:660,width:"100%",maxHeight:"88vh",overflowY:"auto",boxShadow:"0 32px 80px rgba(0,0,0,.22)",border:`1px solid ${T.border}`}}>
        {children}
      </div>
    </div>
  );
}

function MHead({title,subtitle,accent,onClose}) {
  return (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:22}}>
      <div>{accent&&<div style={{marginBottom:8}}>{accent}</div>}
        <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:400,color:T.ink}}>{title}</h2>
        {subtitle&&<p style={{fontSize:12,color:T.inkMuted,marginTop:3}}>{subtitle}</p>}
      </div>
      <button onClick={onClose} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"5px 13px",cursor:"pointer",fontSize:13,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>✕</button>
    </div>
  );
}

function IBox({label,children,span}) {
  return (
    <div style={{background:T.surfaceAlt,borderRadius:10,padding:"10px 14px",gridColumn:span?"1/-1":undefined}}>
      <p style={{fontSize:10,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:T.inkFaint,marginBottom:4}}>{label}</p>
      <div style={{fontSize:13,color:T.ink}}>{children}</div>
    </div>
  );
}

function KpiCard({label, value, sub, accent}) {
  return (
    <div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:"17px 20px",borderTop:`3px solid ${accent||T.gold}`}}>
      <p style={{fontSize:10,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase",color:T.inkFaint,marginBottom:7}}>{label}</p>
      <p style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:400,color:T.ink,lineHeight:1}}>{value}</p>
      {sub && <p style={{fontSize:11,color:T.inkMuted,marginTop:5}}>{sub}</p>}
    </div>
  );
}

export { Card, ScrollTable, MobileCard, McRow, Stitle, PoleBadge, StatutBadge, SortTh, ProgressBar, Modal, MHead, IBox, KpiCard };
