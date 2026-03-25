import React, { useState } from "react";
import { T } from "../theme.js";
import { initStocks } from "../data.js";
import { fmt, useMobile, niveauStock } from "../utils.jsx";
import { Card, Stitle, KpiCard } from "../components/UI.jsx";

const CATS_BTP = ["Liant","Maçonnerie","Ferraillage","Isolation","Cloison","Revêtement","Toiture","Outillage","EPI","Autre"];
const POLES_BTP = [
  {value:"btp",     label:"Gros Œuvre"},
  {value:"info",    label:"Second Œuvre"},
  {value:"print3d", label:"Rénovation"},
  {value:"interne", label:"Coordination"},
];
const TAB_DEFS = [
  {id:"tous",      label:"Tous",           filter:()=>true},
  {id:"liant",     label:"⬡ Liants",       filter:s=>s.categorie==="Liant"},
  {id:"maco",      label:"◈ Maçonnerie",   filter:s=>["Maçonnerie","Ferraillage"].includes(s.categorie)},
  {id:"finitions", label:"◎ Finitions",    filter:s=>["Cloison","Revêtement","Peinture"].includes(s.categorie)},
  {id:"toiture",   label:"⌂ Toiture",      filter:s=>s.categorie==="Toiture"},
  {id:"isolation", label:"❄ Isolation",    filter:s=>s.categorie==="Isolation"},
  {id:"autre",     label:"⊕ Autre",        filter:s=>["Outillage","EPI","Autre"].includes(s.categorie)},
];
const EMPTY_FORM = {nom:"",categorie:"Liant",pole:"btp",qty:0,seuil:0,unite:"kg",prixAchat:0,fournisseur:""};

function PageStocksGlobal() {
  const isMobile = useMobile();
  const [stocks, setStocks] = useState(initStocks);
  const [tab, setTab]       = useState("tous");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]     = useState(EMPTY_FORM);

  // ── HOOKS TOUJOURS EN HAUT ────────────────────────────────
  const critiques = stocks.filter(s=>niveauStock(s)==="critique").length;
  const bas       = stocks.filter(s=>niveauStock(s)==="bas").length;
  const valeur    = stocks.reduce((sum,s)=>sum+(s.qty*s.prixAchat),0);
  const currentFilter = TAB_DEFS.find(t=>t.id===tab)?.filter || (()=>true);
  const filtered  = stocks.filter(currentFilter);

  const openNew  = () => { setForm({...EMPTY_FORM}); setShowForm(true); };
  const openEdit = (s) => { setForm({...s}); setShowForm(true); };
  const cancel   = () => { setShowForm(false); setForm(EMPTY_FORM); };

  const saveStock = () => {
    if (form.id && stocks.find(s=>s.id===form.id)) setStocks(ss=>ss.map(s=>s.id===form.id?form:s));
    else setStocks(ss=>[...ss,{...form,id:Date.now()}]);
    cancel();
  };
  const deleteStock = () => {
    if(window.confirm("Supprimer cet article ?")) { setStocks(ss=>ss.filter(s=>s.id!==form.id)); cancel(); }
  };

  const inp = (extra={}) => ({width:"100%",padding:"9px 12px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none",...extra});
  const lbl = (text) => <label style={{fontSize:11,fontWeight:700,color:T.inkMuted,display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".07em"}}>{text}</label>;

  const TabBtn = ({id,label,count}) => (
    <button onClick={()=>setTab(id)} style={{background:"none",border:"none",cursor:"pointer",padding:"9px 14px",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:tab===id?700:400,color:tab===id?T.gold:T.inkMuted,borderBottom:tab===id?`2px solid ${T.gold}`:"2px solid transparent",marginBottom:-1,display:"flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
      {label}{count!==undefined&&<span style={{background:tab===id?T.goldLight:T.surfaceAlt,color:tab===id?T.goldDark:T.inkFaint,borderRadius:10,padding:"1px 6px",fontSize:10,fontWeight:700}}>{count}</span>}
    </button>
  );

  // ── FORMULAIRE ────────────────────────────────────────────
  if (showForm) return (
    <div>
      <button onClick={cancel} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:12,color:T.inkMuted,marginBottom:20}}>← Annuler</button>
      <Card>
        <Stitle>{form.id?"Modifier le matériau / la fourniture":"Nouveau matériau / fourniture"}</Stitle>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:14}}>
          <div style={{gridColumn:"span 2"}}>
            {lbl("Désignation *")}
            <input style={inp()} value={form.nom} onChange={e=>setForm(f=>({...f,nom:e.target.value}))} placeholder="Ex: Ciment CEM II 42.5, Parpaings 20x20, Acier HA 10mm..."/>
          </div>
          <div>
            {lbl("Catégorie")}
            <select style={inp()} className="sel" value={form.categorie} onChange={e=>setForm(f=>({...f,categorie:e.target.value}))}>
              {CATS_BTP.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            {lbl("Activité")}
            <select style={inp()} className="sel" value={form.pole} onChange={e=>setForm(f=>({...f,pole:e.target.value}))}>
              {POLES_BTP.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div>
            {lbl("Quantité actuelle")}
            <input style={inp()} type="number" step="0.01" value={form.qty} onChange={e=>setForm(f=>({...f,qty:parseFloat(e.target.value)||0}))}/>
          </div>
          <div>
            {lbl("Seuil d'alerte réassort")}
            <input style={inp()} type="number" step="0.01" value={form.seuil} onChange={e=>setForm(f=>({...f,seuil:parseFloat(e.target.value)||0}))}/>
          </div>
          <div>
            {lbl("Unité (kg, m², sac, u, ml...)")}
            <input style={inp()} value={form.unite} onChange={e=>setForm(f=>({...f,unite:e.target.value}))} placeholder="kg, m², sac, u, ml..."/>
          </div>
          <div>
            {lbl("Prix d'achat (€/unité)")}
            <input style={inp()} type="number" step="0.01" value={form.prixAchat} onChange={e=>setForm(f=>({...f,prixAchat:parseFloat(e.target.value)||0}))}/>
          </div>
          <div style={{gridColumn:"span 2"}}>
            {lbl("Fournisseur / Négoce")}
            <input style={inp()} value={form.fournisseur||""} onChange={e=>setForm(f=>({...f,fournisseur:e.target.value}))} placeholder="Ex: Point P, Kiloutou, BigMat..."/>
          </div>
        </div>
        {form.qty>0&&form.seuil>0&&(
          <div style={{marginTop:16,padding:"12px 16px",background:T.surfaceAlt,borderRadius:8,border:`1px solid ${T.border}`}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
              <span style={{fontSize:12,color:T.inkMuted}}>Niveau de stock</span>
              <span style={{fontSize:12,fontWeight:700,color:form.qty<=form.seuil*0.4?T.danger:form.qty<=form.seuil?T.warn:T.ok}}>
                {form.qty<=form.seuil*0.4?"⚠ CRITIQUE":form.qty<=form.seuil?"⚠ BAS":"✓ OK"}
              </span>
            </div>
            <div style={{height:8,background:T.border,borderRadius:4,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${Math.min(100,(form.qty/form.seuil)*50)}%`,background:form.qty<=form.seuil*0.4?T.danger:form.qty<=form.seuil?T.warn:T.ok,borderRadius:4}}/>
            </div>
          </div>
        )}
        <div style={{display:"flex",gap:10,marginTop:20,justifyContent:"flex-end"}}>
          {form.id&&<button onClick={deleteStock} style={{background:T.dangerBg,border:`1px solid ${T.danger}`,borderRadius:8,padding:"9px 16px",cursor:"pointer",fontSize:12,color:T.danger,fontFamily:"Syne,sans-serif",fontWeight:700}}>Supprimer</button>}
          <button onClick={saveStock} style={{background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"9px 22px",cursor:"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700}}>
            {form.id?"Enregistrer les modifications":"Ajouter au stock"}
          </button>
        </div>
      </Card>
    </div>
  );

  // ── LISTE ────────────────────────────────────────────────
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <KpiCard label="Références en stock" value={stocks.length} sub="Tous matériaux confondus" accent={T.gold}/>
        <KpiCard label="Stocks critiques" value={critiques} sub="Sous 40% du seuil" accent={critiques>0?T.danger:T.ok}/>
        <KpiCard label="Stocks bas" value={bas} sub="Réassort recommandé" accent={bas>0?T.warn:T.ok}/>
        <KpiCard label="Valeur stock" value={`${valeur.toLocaleString("fr-FR",{maximumFractionDigits:0})} €`} sub="Au prix d'achat" accent={T.infoPrimary}/>
      </div>
      <div style={{borderBottom:`1px solid ${T.border}`,display:"flex",gap:0,alignItems:"center",overflowX:"auto"}}>
        {TAB_DEFS.map(t=><TabBtn key={t.id} id={t.id} label={t.label} count={stocks.filter(t.filter).length}/>)}
        <button onClick={openNew} style={{marginLeft:"auto",background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700,marginBottom:2,whiteSpace:"nowrap",flexShrink:0}}>
          ✚ Ajouter un matériau
        </button>
      </div>
      <Card>
        <table style={{minWidth:640,width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>
            {[["nom","Désignation"],["categorie","Catégorie"],["qty","Quantité"],["seuil","Seuil"],["prixAchat","Prix achat"],["fournisseur","Fournisseur"]].map(([c,l])=>(
              <th key={c} className="th">{l}</th>
            ))}
            <th className="th">Niveau</th><th className="th" style={{width:40}}></th>
          </tr></thead>
          <tbody>
            {filtered.map(s=>{
              const n=niveauStock(s);
              const nColor=n==="critique"?T.danger:n==="bas"?T.warn:T.ok;
              const nBg=n==="critique"?T.dangerBg:n==="bas"?T.warnBg:T.okBg;
              return (
                <tr key={s.id} className="rh">
                  <td className="td" style={{fontWeight:600}}>{s.nom}</td>
                  <td className="td"><span className="pill" style={{background:T.surfaceAlt,color:T.inkMuted}}>{s.categorie}</span></td>
                  <td className="td">
                    <div style={{display:"flex",gap:5,alignItems:"center"}}>
                      <input type="number" className="inp" value={s.qty} step="0.1" min={0} onChange={e=>setStocks(ss=>ss.map(x=>x.id===s.id?{...x,qty:parseFloat(e.target.value)||0}:x))} style={{width:60}}/>
                      <span style={{fontSize:11,color:T.inkFaint}}>{s.unite}</span>
                    </div>
                  </td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{s.seuil} {s.unite}</td>
                  <td className="td" style={{color:T.inkMuted,fontSize:12}}>{s.prixAchat} €/{s.unite}</td>
                  <td className="td" style={{color:T.inkFaint,fontSize:12}}>{s.fournisseur||"—"}</td>
                  <td className="td">
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <div style={{flex:1,height:5,background:T.border,borderRadius:3,overflow:"hidden",minWidth:40}}>
                        <div style={{height:"100%",width:`${Math.min(100,s.seuil>0?(s.qty/s.seuil)*50:0)}%`,background:nColor,borderRadius:3}}/>
                      </div>
                      <span className="pill" style={{background:nBg,color:nColor,fontSize:10,fontWeight:700}}>{n.toUpperCase()}</span>
                    </div>
                  </td>
                  <td className="td"><button onClick={()=>openEdit(s)} style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:11,color:T.inkMuted}}>✏</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length===0&&(
          <div style={{padding:"32px",textAlign:"center",color:T.inkFaint,fontSize:13}}>
            Aucun article dans cette catégorie.
            <button onClick={openNew} style={{display:"block",margin:"12px auto 0",background:T.gold,color:"#fff",border:"none",borderRadius:8,padding:"8px 16px",cursor:"pointer",fontSize:12,fontFamily:"Syne,sans-serif",fontWeight:700}}>✚ Ajouter</button>
          </div>
        )}
      </Card>
    </div>
  );
}

export default PageStocksGlobal;
