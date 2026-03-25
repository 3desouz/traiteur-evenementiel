import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { POLES, CLIENT_TYPES, initClients } from "../data.js";
import { fmt, fmtDate, getClient, useMobile, useTablet, useSorted } from "../utils.jsx";
import { Card, ScrollTable, Stitle, PoleBadge, SortTh } from "../components/UI.jsx";
import { ClientFormModal } from "../components/Modals.jsx";

function CRM({clients, setClients, onOpenClient, onSaveClient, projets}) {
  const isMobile = useMobile();
  const [filterType, setFT]   = useState("tous");
  const [filterPole, setFP]   = useState("tous");
  const [editClient, setEdit] = useState(null);   // null | false (new) | client object
  const [search, setSearch]   = useState("");

  const filtered = clients.filter(c =>
    (filterType==="tous" || c.type===filterType) &&
    (filterPole==="tous" || c.pole===filterPole) &&
    (!search || c.nom.toLowerCase().includes(search.toLowerCase()) || c.ville?.toLowerCase().includes(search.toLowerCase()))
  );
  const {sorted, sortKey, sortDir, toggle} = useSorted(filtered,"ca","desc");

  const saveClient = (c) => {
    if (clients.find(x=>x.id===c.id)) setClients(cs=>cs.map(x=>x.id===c.id?c:x));
    else setClients(cs=>[...cs,c]);
  };

  const today = new Date();
  const joursDepuis = (d) => {
    if (!d) return null;
    const diff = Math.floor((today-new Date(d))/86400000);
    return diff;
  };

  const joursLabel = (d) => {
    const j = joursDepuis(d);
    if (j===null) return "—";
    if (j===0)  return <span style={{color:T.ok,fontWeight:700}}>Auj.</span>;
    if (j<=30)  return <span style={{color:T.ok,fontSize:11}}>{j}j</span>;
    if (j<=90)  return <span style={{color:T.warn,fontSize:11}}>{j}j</span>;
    return <span style={{color:T.danger,fontSize:11,fontWeight:700}}>{j}j ⚠</span>;
  };

  const [tabCRM, setTabCRM] = React.useState("clients");
  const TabBtnC = ({id,label}) => (
    <button onClick={()=>setTabCRM(id)} style={{background:"none",border:"none",cursor:"pointer",padding:"9px 18px",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:tabCRM===id?700:400,color:tabCRM===id?T.gold:T.inkMuted,borderBottom:tabCRM===id?`2px solid ${T.gold}`:"2px solid transparent",marginBottom:-1}}>
      {label}
    </button>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {/* Onglets */}
      <div style={{borderBottom:`1px solid ${T.border}`,display:"flex",gap:2}}>
        <TabBtnC id="clients" label="👥 Clients"/>
        <TabBtnC id="suivi"   label="🔗 Suivi client"/>
      </div>
      {tabCRM==="suivi" && <PageSuiviClient projets={projets||[]} clients={clients}/>}
      {tabCRM==="clients" && <>

      {/* Modals */}
      {editClient !== null && (
        <ClientFormModal
          client={editClient===false?null:editClient}
          onClose={()=>setEdit(null)}
          onSave={saveClient}
        />
      )}

      {/* Tuiles résumé par type */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        {Object.entries(CLIENT_TYPES).map(([k,ct])=>{
          const count = clients.filter(c=>c.type===k).length;
          const ca    = clients.filter(c=>c.type===k).reduce((s,c)=>s+c.ca,0);
          return (
            <div key={k} onClick={()=>setFT(filterType===k?"tous":k)}
              style={{background:filterType===k?ct.bg:T.surface,border:`1px solid ${filterType===k?ct.color:T.border}`,borderRadius:12,padding:"16px 18px",cursor:"pointer",transition:"all .15s"}}>
              <span className="pill" style={{background:ct.bg,color:ct.color,marginBottom:8,display:"inline-block"}}>{ct.label}</span>
              <p style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:T.ink}}>{count} client{count>1?"s":""}</p>
              <p style={{fontSize:12,color:T.inkMuted,marginTop:3}}>CA cumulé : {fmt(ca)}</p>
            </div>
          );
        })}
      </div>

      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
          <Stitle style={{marginBottom:0}}>Fiches clients</Stitle>
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
            {/* Recherche rapide */}
            <input
              value={search} onChange={e=>setSearch(e.target.value)}
              placeholder="Rechercher un client..."
              style={{fontSize:12,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,padding:"5px 12px",background:T.surfaceAlt,color:T.ink,width:180}}
            />
            <select className="sel" value={filterPole} onChange={e=>setFP(e.target.value)}>
              <option value="tous">Tous les pôles</option>
              <option value="btp">BTP</option>
              <option value="info">Infographie</option>
              <option value="print3d">Impression 3D</option>
            </select>
            {(filterType!=="tous"||filterPole!=="tous"||search) && (
              <button onClick={()=>{setFT("tous");setFP("tous");setSearch("");}}
                style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"4px 12px",cursor:"pointer",fontSize:12,color:T.inkMuted,fontFamily:"Syne,sans-serif"}}>
                Réinitialiser
              </button>
            )}
            <button onClick={()=>setEdit(false)}
              style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"7px 16px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>
              ✚ Nouveau client
            </button>
          </div>
        </div>

        {isMobile ? (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {sorted.map(c=>{
              const ct = CLIENT_TYPES[c.type];
              const pol = POLES[c.pole];
              return (
                <div key={c.id} onClick={()=>onOpenClient(c.id)} style={{background:T.surface,border:"1px solid "+T.border,borderRadius:12,padding:"14px 16px",cursor:"pointer"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                    <div>
                      <p style={{fontWeight:700,fontSize:14,color:T.ink}}>{c.nom}</p>
                      <p style={{fontSize:12,color:T.inkMuted}}>{c.ville}</p>
                    </div>
                    <div style={{display:"flex",gap:5,flexWrap:"wrap",justifyContent:"flex-end"}}>
                      {ct&&<span className="pill" style={{background:ct.bg,color:ct.color}}>{ct.label}</span>}
                      {pol&&<span className="pill" style={{background:pol.bg,color:pol.color}}>{pol.label}</span>}
                    </div>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{fontSize:12,color:T.inkFaint}}>{c.derniereCommande?fmtDate(c.derniereCommande):"Jamais"}</span>
                    <span style={{fontSize:13,fontWeight:700,color:T.gold}}>{fmt(c.ca)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["nom","Entreprise"],["ville","Ville"],["type","Type"],["pole","Pôle"],["derniereCommande","Dernière cmd"],["jours","Inactivité"],["ca","CA total"]].map(([c,l])=>(
              <SortTh key={c} label={l} col={c} sortKey={sortKey} sortDir={sortDir} toggle={toggle}/>
            ))}
            <th className="th" style={{width:100}}></th>
          </tr></thead>
          <tbody>
            {sorted.map(c=>{
              const ct  = CLIENT_TYPES[c.type];
              const pol = POLES[c.pole];
              return (
                <tr key={c.id} className="rh">
                  <td className="td" style={{fontWeight:700,cursor:"pointer"}} onClick={()=>onOpenClient(c.id)}>{c.nom}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{c.ville}</td>
                  <td className="td"><span className="pill" style={{background:ct.bg,color:ct.color}}>{ct.label}</span></td>
                  <td className="td"><span className="pill" style={{background:pol?.bg,color:pol?.color}}>{pol?.icon} {pol?.label}</span></td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{fmtDate(c.derniereCommande)}</td>
                  <td className="td">{joursLabel(c.derniereCommande)}</td>
                  <td className="td" style={{fontWeight:700,color:T.gold}}>{fmt(c.ca)}</td>
                  <td className="td">
                    <div style={{display:"flex",gap:6}}>
                      <button onClick={()=>onOpenClient(c.id)}
                        style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.inkMuted,cursor:"pointer",fontFamily:"Syne,sans-serif"}}>
                        Fiche
                      </button>
                      <button onClick={e=>{e.stopPropagation();setEdit(c);}}
                        style={{background:T.goldLight,border:`1px solid ${T.gold}`,borderRadius:6,padding:"3px 9px",fontSize:11,color:T.goldDark,cursor:"pointer",fontFamily:"Syne,sans-serif",fontWeight:600}}>
                        ✎ Éditer
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {sorted.length===0 && (
              <tr><td colSpan={8} style={{textAlign:"center",padding:"32px 0",color:T.inkFaint,fontSize:13}}>Aucun client trouvé.</td></tr>
            )}
          </tbody>
        </table>
        )}
      </Card>
      </>}
    </div>
  );
}

function PageSuiviClient({projets, clients}) {
  const [search, setSearch] = React.useState("");
  const [copied, setCopied] = React.useState(null);
  const filtered = (projets||[]).filter(p=>!search||p.nom?.toLowerCase().includes(search.toLowerCase()));
  const genererLien = (id) => {
    try { navigator.clipboard.writeText(window.location.origin+"?suivi="+id); } catch(e) {}
    setCopied(id); setTimeout(()=>setCopied(null),2000);
  };
  const sc = (s) => s==="Terminé"?T.ok:s==="En cours"?T.gold:s==="Planifié"?T.infoPrimary:T.inkFaint;
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <Card>
        <Stitle>Liens de suivi client</Stitle>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Filtrer par nom de projet..."
          style={{width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:"1px solid "+T.border,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none",marginBottom:16,boxSizing:"border-box"}}/>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>{["Projet","Client","Statut","Avancement","Lien"].map(h=><th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>
            {filtered.map(p=>{
              const cl=(clients||[]).find(c=>c.id===p.client);
              return <tr key={p.id} className="rh">
                <td className="td" style={{fontWeight:700}}>{p.nom}</td>
                <td className="td" style={{fontSize:12,color:T.inkMuted}}>{cl?.nom||"—"}</td>
                <td className="td"><span style={{fontSize:11,fontWeight:700,color:sc(p.statut)}}>{p.statut}</span></td>
                <td className="td" style={{minWidth:100}}>
                  <div style={{height:6,background:T.border,borderRadius:3,overflow:"hidden"}}>
                    <div style={{height:"100%",width:(p.avancement||0)+"%",background:p.avancement===100?T.ok:T.gold,borderRadius:3}}/>
                  </div>
                  <span style={{fontSize:10,color:T.inkFaint}}>{p.avancement||0}%</span>
                </td>
                <td className="td">
                  <button onClick={()=>genererLien(p.id)} style={{background:copied===p.id?T.okBg:T.surfaceAlt,border:"1px solid "+(copied===p.id?T.ok:T.border),borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:11,color:copied===p.id?T.ok:T.inkMuted,fontFamily:"Syne,sans-serif",fontWeight:700}}>
                    {copied===p.id?"✓ Copié":"📋 Copier"}
                  </button>
                </td>
              </tr>;
            })}
            {filtered.length===0&&<tr><td colSpan={5} style={{textAlign:"center",padding:"24px",color:T.inkFaint,fontSize:13}}>Aucun projet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export { CRM, PageSuiviClient };
