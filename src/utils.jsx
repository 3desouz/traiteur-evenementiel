import React, { useState, useEffect, useMemo, useRef } from "react";
import { T, THEMES } from "./theme.js";
import { initClients, POLES } from "./data.js";

const fmt       = n => (n ?? 0).toLocaleString("fr-FR") + " €";

const fmtDate   = d => d ? new Date(d).toLocaleDateString("fr-FR") : "—";

const getClient = id => initClients.find(c => c.id === id);

function useWindowSize() {
  const [size, setSize] = React.useState({w: typeof window!=="undefined"?window.innerWidth:1200, h: typeof window!=="undefined"?window.innerHeight:800});
  React.useEffect(()=>{
    const h = ()=>setSize({w:window.innerWidth,h:window.innerHeight});
    window.addEventListener("resize",h);
    return ()=>window.removeEventListener("resize",h);
  },[]);
  return size;
}

function useMobile() { const {w} = useWindowSize(); return w < 768; }

function useTablet() { const {w} = useWindowSize(); return w < 1024; }

function getWeekRange() {
  const now = new Date();
  const day = now.getDay() || 7;
  const mon = new Date(now); mon.setDate(now.getDate() - day + 1); mon.setHours(0,0,0,0);
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6); sun.setHours(23,59,59,999);
  return { mon, sun };
}

function niveauStock(s) {
  return s.qty <= s.seuil * 0.4 ? "critique" : s.qty <= s.seuil ? "bas" : "ok";
}

function useSorted(data, defaultKey = null, defaultDir = "asc") {
  const [sortKey, setSK] = useState(defaultKey);
  const [sortDir, setSD] = useState(defaultDir);
  const toggle = k => { if (sortKey === k) setSD(d => d === "asc" ? "desc" : "asc"); else { setSK(k); setSD("asc"); } };
  const sorted = useMemo(() => {
    if (!sortKey) return [...data];
    return [...data].sort((a, b) => {
      const va = a[sortKey], vb = b[sortKey];
      if (typeof va === "number") return sortDir === "asc" ? va - vb : vb - va;
      return sortDir === "asc"
        ? String(va ?? "").localeCompare(String(vb ?? ""), "fr")
        : String(vb ?? "").localeCompare(String(va ?? ""), "fr");
    });
  }, [data, sortKey, sortDir]);
  return { sorted, sortKey, sortDir, toggle };
}

const PIECES_DOSSIER = [
  {id:"dc1",   label:"DC1 — Lettre de candidature"},
  {id:"dc2",   label:"DC2 — Déclaration du candidat"},
  {id:"kbis",  label:"Extrait Kbis (< 3 mois)"},
  {id:"rc",    label:"Attestation RC Pro"},
  {id:"urssaf",label:"Attestation URSSAF"},
  {id:"fisc",  label:"Attestation fiscale"},
  {id:"memo",  label:"Mémoire technique"},
  {id:"refs",  label:"Références similaires (3 min.)"},
  {id:"devis", label:"Bordereau de prix / Devis détaillé"},
  {id:"assur", label:"Attestation assurance décennale (BTP)"},
];

function calcScore(ao) {
  let s = 0;
  const txt = (ao.titre + " " + (ao.description||"") + " " + (ao.notes||"")).toLowerCase();
  if (/(columbarium|cinéraire|funér|sépultur|tombale|memorial|cimetière)/i.test(txt)) s += 3;
  if (/(ouvrage|construction|pose|terrassement|maçon|béton|granit|btp)/i.test(txt)) s += 2;
  if (/(visuel|3d|maquette|rendu|modelis|infograph|cao|bim)/i.test(txt)) s += 2;
  if (ao.montantEstime >= 30000) s += 1;
  if (ao.montantEstime >= 80000) s += 1;
  const jours = Math.ceil((new Date(ao.dateLimite) - new Date()) / 86400000);
  if (jours >= 14) s += 1;
  return Math.min(s, 10);
}

const STATUTS_AO = ["Veille","Analyse","En cours de réponse","Soumis","Gagné","Perdu","Abandonné"];

const DOC_TYPE_ICONS = {plan:"📐", pv:"📋", facture:"💶", livrable:"📦", commande:"📄", autre:"📎"};

const PHOTO_TYPE_COLORS = {avant:"#8A4A4A", chantier:T.btpPrimary, apres:T.ok};

const MAINTENANCE_RESINE = [
  {id:"fep",      label:"Film FEP/nFEP",    seuilH:200,  seuilL:null, unite:"h",    description:"Remplacer le film FEP — risque de fuite résine"},
  {id:"lcd",      label:"Écran LCD",         seuilH:2000, seuilL:null, unite:"h",    description:"Vérifier/remplacer l'écran LCD — perte de précision"},
  {id:"nettfep",  label:"Nettoyage FEP",     seuilH:50,   seuilL:null, unite:"h",    description:"Nettoyer soigneusement le film FEP"},
  {id:"calib",    label:"Calibration plateau",seuilH:100,  seuilL:null, unite:"h",    description:"Recalibrer le plateau d'impression"},
  {id:"graiss",   label:"Graissage rails",    seuilH:500,  seuilL:null, unite:"h",    description:"Graisser les rails et vis sans fin"},
  {id:"vat",      label:"Changement vat",     seuilH:null, seuilL:5,   unite:"L",    description:"Changer la cuve FEP après ~5L de résine"},
  {id:"nettcuve", label:"Nettoyage cuve",      seuilH:null, seuilL:2,   unite:"L",    description:"Nettoyer la cuve en profondeur"},
  {id:"repos",    label:"Repos FEP",           seuilH:8,    seuilL:null, unite:"h/session", description:"Temps de repos recommandé entre longues sessions"},
];

const MAINTENANCE_FDM = [
  {id:"buse_nett", label:"Nettoyage buse",    seuilH:200,  seuilKg:5,  unite:"h",    description:"Nettoyer ou remplacer la buse — risque de bourrage"},
  {id:"buse_remp", label:"Remplacement buse", seuilH:1000, seuilKg:null,unite:"h",   description:"Remplacer la buse — usure progressive"},
  {id:"courroies", label:"Tension courroies",  seuilH:300,  seuilKg:null,unite:"h",   description:"Vérifier et retendre les courroies"},
  {id:"calib_fdm", label:"Calibration plateau",seuilH:100,  seuilKg:null,unite:"h",   description:"Recalibrer le bed leveling"},
  {id:"graiss_fdm",label:"Graissage rails",    seuilH:400,  seuilKg:null,unite:"h",   description:"Graisser les rails linéaires"},
  {id:"extrudeur", label:"Vérif extrudeur",    seuilH:500,  seuilKg:null,unite:"h",   description:"Inspecter les engrenages et roulements extrudeur"},
];

const MACHINES = [
  {id:1, nom:"Elegoo Saturn 4 Ultra", type:"Résine MSLA", status:"active",   hTotal:342, hMois:48, consomAct:"Résine grise", litresTotal:8.2,  alertes:[],
   maintenance:{fep:180,lcd:180,nettfep:45,calib:90,graiss:340,vat:4.1,nettcuve:1.8}},
  {id:2, nom:"Elegoo Neptune 4 Max",  type:"FDM PLA",     status:"active",   hTotal:187, hMois:22, consomAct:"PLA gris",     kgTotal:4.2,      alertes:[],
   maintenance:{buse_nett:180,buse_remp:187,courroies:180,calib_fdm:80,graiss_fdm:180,extrudeur:187}},
  {id:3, nom:"Elegoo Saturn 2",       type:"Résine MSLA", status:"maintenance", hTotal:891, hMois:0, consomAct:"—", litresTotal:22.5, alertes:["Rouleau FEP à changer","Calibration plateau requise"],
   maintenance:{fep:891,lcd:891,nettfep:891,calib:891,graiss:891,vat:891,nettcuve:891}},
];

const STATUTS_3D = ["Devis envoyé","En production","En attente paiement","Livré","Annulé"];

const DEVIS_STATUTS = ["Brouillon","Envoyé","Accepté","Refusé","Expiré"];

const emptyLigne = () => ({id:Date.now()+Math.random(), desc:"", qte:1, unite:"heure", prixUnit:0, tva:20});

const initDevis = [
  {
    id:1, numero:"DEV-2025-001", client:1, statut:"Envoyé",
    dateCreation:"2025-07-01", dateValidite:"2025-07-31",
    objet:"Extension columbarium Nancy — dossier complet",
    notes:"Acompte 30% à la commande. Délai de réalisation : 6 semaines.",
    lignes:[
      {id:1, desc:"Plans Solidworks + coupes techniques", qte:14, unite:"heure", prixUnit:85, tva:20},
      {id:2, desc:"Rendu photoréaliste 3DS Max (4 vues)", qte:8,  unite:"heure", prixUnit:95, tva:20},
      {id:3, desc:"Vidéo présentation Unreal Engine",     qte:12, unite:"heure", prixUnit:110,tva:20},
      {id:4, desc:"Dossier insertion paysagère (PDF)",    qte:1,  unite:"forfait",prixUnit:400,tva:20},
    ],
  },
  {
    id:2, numero:"DEV-2025-002", client:2, statut:"Accepté",
    dateCreation:"2025-06-15", dateValidite:"2025-07-15",
    objet:"Columbarium Block C — pose 48 cases granit noir",
    notes:"Devis accepté le 20/06. Chantier planifié septembre 2025.",
    lignes:[
      {id:1, desc:"Terrassement et fondations béton armé", qte:1,  unite:"forfait",prixUnit:4200, tva:20},
      {id:2, desc:"Pose columbarium granit noir",          qte:48, unite:"case",   prixUnit:380,  tva:20},
      {id:3, desc:"Joints époxy et finitions",             qte:1,  unite:"forfait",prixUnit:800,  tva:20},
    ],
  },
];

let _nextDevisId = 3;

const _nextDevisNum = () => `DEV-${new Date().getFullYear()}-${String(_nextDevisId++).padStart(3,"0")}`;

const calcLigne  = l => l.qte * l.prixUnit;

const calcHT     = lignes => lignes.reduce((s,l)=>s+calcLigne(l),0);

const calcTVA    = lignes => lignes.reduce((s,l)=>s+calcLigne(l)*l.tva/100,0);

const calcTTC    = lignes => calcHT(lignes)+calcTVA(lignes);

const initVitrineProjects = [
  {
    id:1, titre:"Columbarium Block C — Rendu photoréaliste", categorie:"Visuel 3D",
    client:"Funérarium Schmitt", annee:2025, favori:true,
    description:"Rendu 3DS Max + insertion site réel pour validation conseil municipal. 4 vues + animation.",
    tags:["3DS Max","Photoréalisme","Columbarium","Grand Est"],
    couleur:T.infoPrimary,
  },
  {
    id:2, titre:"Extension Nancy — Plan masse Solidworks", categorie:"Dessin technique",
    client:"Mairie de Nancy", annee:2025, favori:true,
    description:"Plans d'exécution complets : plan de masse, coupes, détails constructifs, cotations.",
    tags:["Solidworks","Plans","BTP","Architecture"],
    couleur:T.btpPrimary,
  },
  {
    id:3, titre:"Vidéo Unreal Engine — Présentation conseil", categorie:"Vidéo 3D",
    client:"Mairie de Nancy", annee:2025, favori:false,
    description:"Animation 3D temps réel Unreal Engine 5. Visite virtuelle du futur columbarium.",
    tags:["Unreal Engine","Animation","Vidéo","Architecture"],
    couleur:T.print3dPrimary,
  },
  {
    id:4, titre:"Identité visuelle Funérarium Schmitt", categorie:"Création / identité",
    client:"Funérarium Schmitt", annee:2024, favori:true,
    description:"Logo, charte graphique, supports print : flyers, cartes, signalétique extérieure.",
    tags:["Identité","Logo","Print","Signalétique"],
    couleur:T.gold,
  },
  {
    id:5, titre:"Maquette architecturale 1/50", categorie:"Visuel 3D",
    client:"Mairie de Vandœuvre", annee:2025, favori:false,
    description:"Maquette résine grise impression 3D. Présentation au conseil de quartier.",
    tags:["Impression 3D","Maquette","Résine","Architecture"],
    couleur:T.print3dPrimary,
  },
  {
    id:6, titre:"Signalétique parking 34 panneaux", categorie:"Création / identité",
    client:"Mairie de Vandœuvre", annee:2025, favori:false,
    description:"Conception Illustrator + fichiers BAT. 34 panneaux de signalétique routière et piétonne.",
    tags:["Signalétique","Illustrator","Fichiers BAT","Mairie"],
    couleur:T.gold,
  },
];

const VITRINE_CATS = ["Tous","Visuel 3D","Dessin technique","Vidéo 3D","Création / identité"];

const initStatsVitrine = {
  projets: 47,
  clients: 23,
  annees:  6,
  satisfaction: 100,
};

const initModelsDevis = [
  {
    id:1, nom:"Rendu 3D standard", pole:"info",
    lignes:[
      {id:1,desc:"Modélisation 3D scène",qte:1,unite:"forfait",prixUnit:800,tva:20},
      {id:2,desc:"Rendu photoréaliste (4 vues)",qte:4,unite:"vue",prixUnit:180,tva:20},
      {id:3,desc:"Retouches & livrables",qte:2,unite:"heure",prixUnit:85,tva:20},
    ]
  },
  {
    id:2, nom:"Plans techniques Solidworks", pole:"info",
    lignes:[
      {id:1,desc:"Plans d'exécution Solidworks",qte:1,unite:"forfait",prixUnit:600,tva:20},
      {id:2,desc:"Coupes & détails constructifs",qte:3,unite:"vue",prixUnit:120,tva:20},
    ]
  },
  {
    id:3, nom:"Pose columbarium — standard", pole:"btp",
    lignes:[
      {id:1,desc:"Pose cases columbarium granit",qte:12,unite:"case",prixUnit:380,tva:20},
      {id:2,desc:"Terrassement & fondations",qte:8,unite:"heure",prixUnit:65,tva:20},
      {id:3,desc:"Scellement & finitions",qte:1,unite:"forfait",prixUnit:400,tva:20},
    ]
  },
  {
    id:4, nom:"Figurines impression 3D", pole:"print3d",
    lignes:[
      {id:1,desc:"Modélisation 3D figurine",qte:1,unite:"forfait",prixUnit:180,tva:20},
      {id:2,desc:"Impression résine SLA",qte:100,unite:"cm³",prixUnit:45,tva:20},
      {id:3,desc:"Peinture & finition",qte:1,unite:"forfait",prixUnit:150,tva:20},
    ]
  },
];

const initPoseurs = [
  {
    id:1, token:"PSR-2025-001", nom:"Équipe Dupont Maçonnerie", email:"maconnerie.dupont@email.fr", tel:"06 00 00 00 03",
    avatar:"DP", couleur:T.btpPrimary,
    chantiers:[2,7], // IDs de projets BTP assignés
    stats:{ chantiersFaits:12, caGenere:187000, savOuverts:1, noteMoyenne:4.6 },
  },
  {
    id:2, token:"PSR-2025-002", nom:"Associé BTP", email:"associe@btp-associe.fr", tel:"06 00 00 00 02",
    avatar:"AB", couleur:T.infoPrimary,
    chantiers:[4], // Pose extension Nancy
    stats:{ chantiersFaits:8, caGenere:124000, savOuverts:0, noteMoyenne:4.8 },
  },
];

const ICONS = {
  dashboard:   <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/><rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>,
  projets:     <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="2" width="12" height="12" rx="2"/><line x1="5" y1="6" x2="11" y2="6"/><line x1="5" y1="9" x2="9" y2="9"/></svg>,
  devis:       <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 1h6l3 3v10a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><line x1="5" y1="7" x2="11" y2="7"/><line x1="5" y1="9.5" x2="11" y2="9.5"/><line x1="5" y1="12" x2="8" y2="12"/></svg>,
  ao:          <svg width="16" height="14" viewBox="0 0 18 14" fill="currentColor"><text x="0" y="12" fontSize="12" fontFamily="'Playfair Display',serif" fontWeight="700" letterSpacing="-0.5" fill="currentColor">AO</text></svg>,
  infographie: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>,
  archives:    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1" y="1" width="14" height="4" rx="1"/><rect x="1" y="7" width="14" height="4" rx="1"/><rect x="1" y="13" width="14" height="2" rx="1"/></svg>,
  print3d:     <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M8 1l6 3.5v7L8 15l-6-3.5v-7L8 1z"/><path d="M8 1v7M14 4.5l-6 3.5M2 4.5l6 3.5"/></svg>,
  finances:    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="9" width="3" height="5" rx="0.5"/><rect x="6" y="6" width="3" height="8" rx="0.5"/><rect x="11" y="3" width="3" height="11" rx="0.5"/><rect x="0" y="14.2" width="16" height="1.2" rx="0.5"/></svg>,
  crm:         <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1" y="2" width="14" height="12" rx="2"/><circle cx="5.5" cy="7.5" r="1.8"/><line x1="9" y1="5.5" x2="13" y2="5.5"/><line x1="9" y1="8.5" x2="13" y2="8.5"/><line x1="9" y1="11.5" x2="11" y2="11.5"/></svg>,
  btp:         <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 13L8 3l6 10H2z"/><line x1="8" y1="3" x2="8" y2="13"/><line x1="4" y1="9" x2="12" y2="9"/></svg>,
  stocks:      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1" y="10" width="14" height="4" rx="1"/><rect x="2" y="6" width="12" height="4"/><rect x="3" y="2" width="10" height="4"/></svg>,
  ia:          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="6"/><path d="M6 10c0-2 4-2 4-4a2 2 0 00-4 0"/><circle cx="8" cy="12" r=".8" fill="currentColor" stroke="none"/></svg>,
  tarifs:      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1" y="2" width="14" height="12" rx="2"/><line x1="1" y1="6" x2="15" y2="6"/><line x1="5" y1="2" x2="5" y2="14"/><line x1="7" y1="9" x2="13" y2="9"/><line x1="7" y1="11.5" x2="11" y2="11.5"/></svg>,
  calendrier:  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1" y="2" width="14" height="13" rx="2"/><line x1="1" y1="6" x2="15" y2="6"/><line x1="5" y1="1" x2="5" y2="4"/><line x1="11" y1="1" x2="11" y2="4"/><rect x="4" y="8" width="2" height="2" rx="0.5" fill="currentColor" stroke="none"/><rect x="7" y="8" width="2" height="2" rx="0.5" fill="currentColor" stroke="none"/><rect x="10" y="8" width="2" height="2" rx="0.5" fill="currentColor" stroke="none"/><rect x="4" y="11" width="2" height="2" rx="0.5" fill="currentColor" stroke="none"/><rect x="7" y="11" width="2" height="2" rx="0.5" fill="currentColor" stroke="none"/></svg>,
  suivi:       <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="6"/><path d="M8 4v4l3 2"/></svg>,
  poseur:      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="8" width="12" height="6" rx="1"/><path d="M5 8V6a3 3 0 016 0v2"/><line x1="8" y1="11" x2="8" y2="13"/></svg>,
};

const PAGES = [
  {key:"dashboard",   icon:ICONS.dashboard,   label:"Tableau de bord"},
  {key:"projets",     icon:ICONS.projets,     label:"Événements"},
  {key:"finances",    icon:ICONS.finances,    label:"Finances"},
  {key:"crm",         icon:ICONS.crm,         label:"Clients"},
  {key:"archives",    icon:ICONS.archives,    label:"Archives"},
  {key:"stocks",      icon:ICONS.stocks,      label:"Stock cuisine"},
  {key:"ia",          icon:ICONS.ia,          label:"Assistant IA"},
  {key:"calendrier",  icon:ICONS.calendrier,  label:"Planning événements"},
  {key:"tarifs",      icon:ICONS.tarifs,      label:"Tarifs"},
];

function exportCSV(data, filename, headers) {
  const csvRows = [
    headers.map(h=>h.label).join(";"),
    ...data.map(row =>
      headers.map(h=>{
        const v = h.fn ? h.fn(row) : (row[h.key]??"");
        const s = String(v).replace(/"/g,'""');
        return s.includes(";")||s.includes("\n")?`"${s}"`:s;
      }).join(";")
    )
  ];
  const blob = new Blob(["\uFEFF"+csvRows.join("\n")], {type:"text/csv;charset=utf-8;"});
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export { fmt, fmtDate, getClient, useWindowSize, useMobile, useTablet, getWeekRange, niveauStock, useSorted, PIECES_DOSSIER, calcScore, STATUTS_AO, DOC_TYPE_ICONS, PHOTO_TYPE_COLORS, MAINTENANCE_RESINE, MAINTENANCE_FDM, MACHINES, STATUTS_3D, DEVIS_STATUTS, emptyLigne, initDevis, _nextDevisId, _nextDevisNum, calcLigne, calcHT, calcTVA, calcTTC, initVitrineProjects, VITRINE_CATS, initStatsVitrine, initModelsDevis, initPoseurs, ICONS, PAGES, exportCSV };
