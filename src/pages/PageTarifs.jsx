import React, { useState } from "react";
import { T } from "../theme.js";
import { useMobile } from "../utils.jsx";
import { Card, Stitle, KpiCard } from "../components/UI.jsx";
const GRILLE = [
  {categorie:"Mariage",prestation:"Vin d'honneur 2h — canapés 8 pièces",unite:"pp",prix_min:22,prix_max:32,notes:"Hors service"},
  {categorie:"Mariage",prestation:"Vin d'honneur 3h — canapés 12 pièces",unite:"pp",prix_min:30,prix_max:42,notes:""},
  {categorie:"Mariage",prestation:"Dîner assis menu 3 plats",unite:"pp",prix_min:55,prix_max:75,notes:"Hors vins et service"},
  {categorie:"Mariage",prestation:"Dîner assis menu 4 plats gastronomique",unite:"pp",prix_min:75,prix_max:110,notes:"Hors vins et service"},
  {categorie:"Mariage",prestation:"Personnel de service (serveur)",unite:"heure",prix_min:22,prix_max:28,notes:"Par serveur"},
  {categorie:"Mariage",prestation:"Location vaisselle et mobilier",unite:"pp",prix_min:8,prix_max:18,notes:"Forfait"},
  {categorie:"Mariage",prestation:"Pièce montée choux",unite:"u",prix_min:4,prix_max:7,notes:"Par choux"},
  {categorie:"Événement entreprise",prestation:"Pause café simple",unite:"pp",prix_min:6,prix_max:10,notes:"Viennoiseries + boissons"},
  {categorie:"Événement entreprise",prestation:"Pause café complète",unite:"pp",prix_min:10,prix_max:16,notes:"Salé + sucré + boissons"},
  {categorie:"Événement entreprise",prestation:"Buffet déjeuner travail",unite:"pp",prix_min:22,prix_max:35,notes:"Entrée + plat + dessert + boissons"},
  {categorie:"Événement entreprise",prestation:"Cocktail dinatoire",unite:"pp",prix_min:24,prix_max:38,notes:"Canapés 10 pièces + boissons"},
  {categorie:"Événement entreprise",prestation:"Séminaire 2 jours (all in)",unite:"pp",prix_min:85,prix_max:150,notes:"Pauses + déjeuners + dîner"},
  {categorie:"Cocktail / Réception",prestation:"Canapés variés (par pièce)",unite:"pièce",prix_min:2,prix_max:3.5,notes:"Maison, fait le jour J"},
  {categorie:"Cocktail / Réception",prestation:"Verrines (par pièce)",unite:"pièce",prix_min:3,prix_max:5,notes:""},
  {categorie:"Cocktail / Réception",prestation:"Planches charcuterie + fromage",unite:"8pp",prix_min:45,prix_max:80,notes:""},
  {categorie:"Cocktail / Réception",prestation:"Mise en place + matériel",unite:"forfait",prix_min:150,prix_max:400,notes:"Selon nombre de personnes"},
  {categorie:"Livraison plateaux",prestation:"Plateau repas individuel",unite:"plateau",prix_min:13,prix_max:18,notes:"Entrée + plat + dessert"},
  {categorie:"Livraison plateaux",prestation:"Plateau petit-déjeuner",unite:"plateau",prix_min:10,prix_max:15,notes:""},
  {categorie:"Livraison plateaux",prestation:"Livraison (forfait)",unite:"livraison",prix_min:15,prix_max:35,notes:"Selon distance"},
  {categorie:"Livraison plateaux",prestation:"Abonnement hebdo (5 plateaux/sem)",unite:"sem",prix_min:55,prix_max:75,notes:"Par personne"},
];
const CATS = ['Mariage', 'Événement entreprise', 'Cocktail / Réception', 'Livraison plateaux'];
const CAT_COLORS = {"Mariage":"#C8960A","Événement entreprise":"#4A6A9A","Cocktail / Réception":"#8A3A6A","Livraison plateaux":"#3A8A5A"};
export default function PageTarifs() {
  const isMobile = useMobile();
  const [cat,setCat] = useState("Tous");
  const [q,setQ] = useState("");
  const rows = GRILLE.filter(r=>(cat==="Tous"||r.categorie===cat)&&(!q||r.prestation.toLowerCase().includes(q.toLowerCase())));
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:12}}>
        <div>
          <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:isMobile?22:28,fontWeight:400,color:T.ink}}>Grille tarifaire</h1>
          <p style={{fontSize:12,color:T.inkMuted}}>Tarifs indicatifs TTC — Toulouse & Occitanie · 2025</p>
        </div>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="🔍 Rechercher..." style={{padding:"8px 14px",fontSize:12,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:8,background:T.surfaceAlt,color:T.ink,outline:"none",width:200}}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:14}}>
        <KpiCard key="Prestations" label="Prestations" value="28" sub="5 catégories" accent={T.gold}/>,<KpiCard key="Cocktail" label="Cocktail" value="dès 22 €/pers" sub="Canapés + boissons" accent={T.gold}/>,<KpiCard key="Dîner assis" label="Dîner assis" value="dès 55 €/pers" sub="Menu 3 plats" accent={T.gold}/>,<KpiCard key="Plateau livré" label="Plateau livré" value="dès 13 €" sub="Entrée + plat + dessert" accent={T.gold}/>
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {["Tous",...CATS].map(c=>{
          const color=c==="Tous"?T.gold:CAT_COLORS[c]||T.inkMuted;
          const active=cat===c;
          return(<button key={c} onClick={()=>setCat(c)} style={{background:active?color:"transparent",color:active?"#fff":color,border:`1.5px solid ${color}`,borderRadius:20,padding:"5px 14px",cursor:"pointer",fontSize:11,fontFamily:"Syne,sans-serif",fontWeight:active?700:500}}>{c}</button>);
        })}
        <span style={{marginLeft:"auto",fontSize:11,color:T.inkFaint}}>{rows.length} prestation{rows.length>1?"s":""}</span>
      </div>
      {CATS.filter(c=>cat==="Tous"||cat===c).map(c=>{
        const r=rows.filter(x=>x.categorie===c); if(!r.length) return null;
        const color=CAT_COLORS[c]||T.gold;
        return (<Card key={c}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
            <div style={{width:4,height:22,borderRadius:2,background:color,flexShrink:0}}/>
            <Stitle style={{marginBottom:0,color}}>{""+c}</Stitle>
            <span style={{fontSize:11,color:T.inkFaint,marginLeft:"auto"}}>{r.length} prestation{r.length>1?"s":""}</span>
          </div>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",minWidth:500,borderCollapse:"collapse"}}>
              <thead><tr>{[["prestation","Prestation"],["unite","Unité"],["prix_min","Min HT"],["prix_max","Max HT"],["notes","Remarques"]].map(([k,l])=><th key={k} className="th">{l}</th>)}</tr></thead>
              <tbody>{r.map((x,i)=>{
                const m=x.prix_max>0&&x.prix_min!==x.prix_max?Math.round((x.prix_min+x.prix_max)/2):null;
                return(<tr key={i} className="rh">
                  <td className="td" style={{fontWeight:600}}>{""+x.prestation}</td>
                  <td className="td"><span className="pill" style={{background:T.surfaceAlt,color:T.inkMuted}}>{""+x.unite}</span></td>
                  <td className="td" style={{color:T.ok,fontWeight:700}}>{""+( x.prix_min>0?x.prix_min+" €":"Sur devis" )}</td>
                  <td className="td"><div style={{display:"flex",alignItems:"center",gap:6}}><span style={{fontWeight:700,color:T.danger}}>{""+( x.prix_max>0?x.prix_max+" €":"—" )}</span>{m&&<span style={{fontSize:10,color:T.inkFaint,background:T.surfaceAlt,borderRadius:4,padding:"1px 6px"}}>moy.{m}€</span>}</div></td>
                  <td className="td" style={{color:T.inkFaint,fontSize:11}}>{""+( x.notes||"—" )}</td>
                </tr>);
              })}
              </tbody>
            </table>
          </div>
        </Card>);
      })}
      <div style={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:12,padding:"14px 18px",display:"flex",gap:10}}>
        <span style={{fontSize:16}}>ℹ️</span>
        <p style={{fontSize:11,color:T.inkMuted,lineHeight:1.7}}><strong>Prix indicatifs HT 2025.</strong> Ces tarifs sont donnés à titre indicatif. Tout engagement de prix fait l'objet d'un devis signé. TVA applicable selon réglementation en vigueur.</p>
      </div>
    </div>
  );
}