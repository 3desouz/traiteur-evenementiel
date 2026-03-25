import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { T } from "../theme.js";
import { fmt, fmtDate, getClient } from "../utils.jsx";
import { initClients, CLIENT_TYPES, POLES } from "../data.js";
import { Card, Stitle, PoleBadge } from "./UI.jsx";

function SearchOverlay({projets, factures, commandes3d, clients, onClose, onOpenProjet, onOpenClient}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("tous"); // tous | projet | client | facture | commande
  const query = q.toLowerCase().trim();

  const results = useMemo(() => {
    if (query.length < 2) return [];
    const out = [];
    if (filter==="tous"||filter==="projet") {
      projets.forEach(p => {
        const cl = (clients||initClients).find(c=>c.id===p.client);
        if ([p.nom, p.desc, cl?.nom].some(s=>s?.toLowerCase().includes(query)))
          out.push({type:"projet", label:p.nom, sub:cl?.nom||"", badge:p.statut, data:p, icon:"◈"});
      });
    }
    if (filter==="tous"||filter==="client") {
      (clients||initClients).forEach(c => {
        if ([c.nom, c.ville, c.siren].some(s=>s?.toLowerCase().includes(query)))
          out.push({type:"client", label:c.nom, sub:c.ville, badge:CLIENT_TYPES[c.type]?.label, data:c, icon:"👤"});
      });
    }
    if (filter==="tous"||filter==="facture") {
      factures.forEach(f => {
        const cl = (clients||initClients).find(c=>c.id===f.client);
        if ([f.id, f.desc, cl?.nom].some(s=>s?.toLowerCase().includes(query)))
          out.push({type:"facture", label:f.id, sub:`${cl?.nom||""} — ${f.montant?.toLocaleString("fr-FR")} €`, badge:f.statut, data:f, icon:"💶"});
      });
    }
    if (filter==="tous"||filter==="commande") {
      commandes3d.forEach(c => {
        const cl = (clients||initClients).find(x=>x.id===c.client);
        if ([c.id, c.service, cl?.nom].some(s=>s?.toLowerCase().includes(query)))
          out.push({type:"commande", label:c.id, sub:`${cl?.nom||""} — ${c.service||""}`, badge:c.statut, data:c, icon:"🖨️"});
      });
    }
    return out.slice(0, 20);
  }, [query, filter, projets, factures, commandes3d, clients]);

  const FILTERS = [
    {id:"tous", label:"Tout"},
    {id:"projet", label:"Projets"},
    {id:"client", label:"Clients"},
    {id:"facture", label:"Factures"},
    {id:"commande", label:"3D"},
  ];

  React.useEffect(() => {
    const input = document.getElementById("search-input");
    if (input) input.focus();
  }, []);

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(20,18,16,.75)",zIndex:900,display:"flex",alignItems:"flex-start",justifyContent:"center",paddingTop:80,backdropFilter:"blur(4px)"}}
      onClick={onClose}>
      <div style={{background:T.surface,borderRadius:16,width:"100%",maxWidth:600,boxShadow:"0 24px 60px rgba(0,0,0,.3)",overflow:"hidden"}}
        onClick={e=>e.stopPropagation()}>
        {/* Barre de recherche */}
        <div style={{display:"flex",alignItems:"center",gap:12,padding:"16px 20px",borderBottom:`1px solid ${T.border}`}}>
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke={T.gold} strokeWidth="1.8"><circle cx="6.5" cy="6.5" r="4.5"/><line x1="10" y1="10" x2="14" y2="14"/></svg>
          <input id="search-input" value={q} onChange={e=>setQ(e.target.value)}
            placeholder="Rechercher projets, clients, factures…"
            style={{flex:1,background:"none",border:"none",outline:"none",fontSize:16,fontFamily:"Syne,sans-serif",color:T.ink}}/>
          <kbd onClick={onClose} style={{fontSize:11,color:T.inkFaint,background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:5,padding:"2px 7px",cursor:"pointer"}}>Esc</kbd>
        </div>
        {/* Filtres */}
        <div style={{display:"flex",gap:6,padding:"10px 20px",borderBottom:`1px solid ${T.border}`}}>
          {FILTERS.map(f=>(
            <button key={f.id} onClick={()=>setFilter(f.id)}
              style={{background:filter===f.id?T.gold:T.surfaceAlt,color:filter===f.id?"#fff":T.inkMuted,border:`1px solid ${filter===f.id?T.gold:T.border}`,borderRadius:20,padding:"3px 12px",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Syne,sans-serif"}}>
              {f.label}
            </button>
          ))}
        </div>
        {/* Résultats */}
        <div style={{maxHeight:400,overflowY:"auto"}}>
          {q.length < 2 && (
            <p style={{textAlign:"center",padding:"32px 20px",color:T.inkFaint,fontSize:13}}>Tapez au moins 2 caractères…</p>
          )}
          {q.length >= 2 && results.length === 0 && (
            <p style={{textAlign:"center",padding:"32px 20px",color:T.inkFaint,fontSize:13}}>Aucun résultat pour «{q}»</p>
          )}
          {results.map((r,i) => (
            <div key={i} onClick={()=>{
              if (r.type==="projet") onOpenProjet(r.data);
              else if (r.type==="client") onOpenClient(r.data.id);
              onClose();
            }} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 20px",cursor:"pointer",borderBottom:`1px solid ${T.borderLight}`}}
              onMouseEnter={e=>e.currentTarget.style.background=T.surfaceAlt}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <span style={{fontSize:18,flexShrink:0}}>{r.icon}</span>
              <div style={{flex:1,minWidth:0}}>
                <p style={{fontWeight:700,fontSize:13,color:T.ink,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.label}</p>
                {r.sub&&<p style={{fontSize:11,color:T.inkMuted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.sub}</p>}
              </div>
              {r.badge&&<span className="pill" style={{background:T.surfaceAlt,color:T.inkMuted,fontSize:10,flexShrink:0}}>{r.badge}</span>}
              <span style={{fontSize:11,color:T.inkFaint,flexShrink:0,textTransform:"uppercase",letterSpacing:".06em"}}>{r.type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SearchOverlay;
