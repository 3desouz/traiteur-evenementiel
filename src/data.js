import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
export const POLES = {
  mariage:    { label:"Mariage",             color:"#C8960A", bg:"#FAF0CC", icon:"💍" },
  entreprise: { label:"Événement entreprise",color:"#4A6A9A", bg:"#D4E0F4", icon:"🏢" },
  cocktail:   { label:"Cocktail / Vin d'honneur",color:"#8A3A6A",bg:"#F0D4E8",icon:"🥂" },
  livraison:  { label:"Livraison plateau",   color:"#3A8A5A", bg:"#CCF0DC", icon:"📦" },
};
export const CLIENT_TYPES = {
  particulier:  { label:"Particulier",    color:"#C8960A", bg:"#FAF0CC" },
  entreprise:   { label:"Entreprise",     color:"#4A6A9A", bg:"#D4E0F4" },
  association:  { label:"Association",    color:"#8A3A6A", bg:"#F0D4E8" },
  collectivite: { label:"Collectivité",   color:"#3A8A5A", bg:"#CCF0DC" },
};
export const initClients = [
  { id:1,  nom:"M. et Mme Beaumont",       ville:"Toulouse (31)",  contact:"06 11 22 33 44",              siren:"",          type:"particulier", acquisition:"Instagram",       ca:12400, derniereCommande:"2025-07-20", notes:"Mariage 180 couverts 28 septembre. Buffet + service + cocktail.",  pole:"mariage" },
  { id:2,  nom:"Airbus Group SE",          ville:"Colomiers (31)", contact:"Mme Laurent — 05 61 11 22 33",siren:"383474814", type:"entreprise",  acquisition:"Recommandation",  ca:28000, derniereCommande:"2025-07-10", notes:"Séminaires + cocktails récurrents. 50-200 personnes.",            pole:"entreprise" },
  { id:3,  nom:"Mairie de Colomiers",      ville:"Colomiers (31)", contact:"M. Perron — 05 61 44 55 66",  siren:"213100482", type:"collectivite",acquisition:"AO",              ca:8800,  derniereCommande:"2025-07-15", notes:"Réceptions officielles + cérémonies. Contrat annuel.",            pole:"entreprise" },
  { id:4,  nom:"Association Festiv 31",    ville:"Toulouse (31)",  contact:"Mme Roux — 06 55 44 33 22",  siren:"498123111", type:"association",  acquisition:"Bouche-à-oreille",ca:4200,  derniereCommande:"2025-06-30", notes:"Festival estival. Buffet 400 personnes 14 juillet.",              pole:"cocktail" },
  { id:5,  nom:"Cabinet Dupont & Associés",ville:"Toulouse (31)",  contact:"M. Dupont — 05 61 77 88 99", siren:"387001111", type:"entreprise",  acquisition:"LinkedIn",        ca:3600,  derniereCommande:"2025-07-05", notes:"Cocktail recrutement mensuel 30-50 personnes.",                  pole:"cocktail" },
  { id:6,  nom:"M. Renaud Stéphane",      ville:"Blagnac (31)",   contact:"06 33 22 11 00",              siren:"",          type:"particulier", acquisition:"Site web",        ca:480,   derniereCommande:"2025-07-22", notes:"Plateau repas bureau semaine.",                                  pole:"livraison" },
];
export const INFOGRAPHIE_CATS = ["Mariage","Cocktail / Vin d'honneur","Séminaire entreprise","Buffet réception","Livraison plateau"];
export const initProjets = [
  { id:1, pole:"mariage",    nom:"Mariage Beaumont — 180 couverts, 28 sept.",      client:1, statut:"Planifié",  datedemande:"2025-07-15", date:"2025-09-28", montant:14400, heures:48, heuresSaisies:8,  responsable:"Lucas (chef traiteur)", desc:"Dîner assis 180 + vin d'honneur 220 personnes. Menu 4 plats. Service inclus.", avancement:17, adresse:"Château de Mamont, 31600 Muret", dateConfirmee:true,  sav:false },
  { id:2, pole:"entreprise", nom:"Séminaire Airbus — 120 personnes, 15 sept.",     client:2, statut:"Planifié",  datedemande:"2025-07-20", date:"2025-09-15", montant:6800,  heures:16, heuresSaisies:0,  responsable:"Sophie (événementiel)", desc:"Buffet déjeuner + 2 pauses café séminaire 2 jours. Livraison + service.", avancement:0,  adresse:"Airbus Campus, Colomiers",      dateConfirmee:true,  sav:false },
  { id:3, pole:"cocktail",   nom:"Cocktail recrutement Dupont & Associés",         client:5, statut:"En cours",  datedemande:"2025-07-10", date:"2025-07-25", montant:980,   heures:6,  heuresSaisies:4,  responsable:"Lucas (chef traiteur)", desc:"Cocktail dinatoire 40 personnes. Canapés 12 pièces/pp + boissons.", avancement:67, adresse:"Cabinet Dupont, Toulouse",      dateConfirmee:true,  sav:false },
  { id:4, pole:"cocktail",   nom:"Buffet Festival Festiv 31 — 400 pers.",          client:4, statut:"Planifié",  datedemande:"2025-07-05", date:"2025-07-14", montant:4800,  heures:20, heuresSaisies:0,  responsable:"Sophie (événementiel)", desc:"Buffet festif 400 personnes 14 juillet. Grillades + spécialités régionales.", avancement:0,  adresse:"Parc de la mairie, Toulouse",   dateConfirmee:true,  sav:false },
  { id:5, pole:"livraison",  nom:"Plateaux repas hebdo — M. Renaud (4 sem.)",      client:6, statut:"Terminé",   datedemande:"2025-07-01", date:"2025-07-22", montant:480,   heures:4,  heuresSaisies:4,  responsable:"Paul (livreur)",         desc:"4 semaines × 3 plateaux/semaine. Menu équilibré. Livraison 12h30.", avancement:100,adresse:"Blagnac",                       dateConfirmee:true,  sav:false },
  { id:6, pole:"entreprise", nom:"Réception officielle Mairie Colomiers",          client:3, statut:"À faire",   datedemande:"2025-07-25", date:"2025-10-10", montant:3200,  heures:10, heuresSaisies:0,  responsable:"Sophie (événementiel)", desc:"Cocktail inauguration 80 personnes. Produits locaux du Lauragais.", avancement:0,  adresse:"Mairie de Colomiers",           dateConfirmee:false, sav:false },
];
export const initStocks = [
  { id:1,  nom:"Verres à vin cristal (boite 24)",       categorie:"Vaisselle",   pole:"mariage",    qty:8,   unite:"boite",  seuil:4,  prixAchat:45,  fournisseur:"Pro Hôtel" },
  { id:2,  nom:"Assiettes plates blanches 28cm (boite 12)",categorie:"Vaisselle",pole:"mariage",    qty:20,  unite:"boite",  seuil:8,  prixAchat:28,  fournisseur:"Pro Hôtel" },
  { id:3,  nom:"Couverts inox 18/10 (boite 12)",        categorie:"Vaisselle",   pole:"mariage",    qty:15,  unite:"boite",  seuil:6,  prixAchat:32,  fournisseur:"Pro Hôtel" },
  { id:4,  nom:"Nappe coton blanc 290x290cm",           categorie:"Linge",       pole:"mariage",    qty:12,  unite:"u",      seuil:4,  prixAchat:22,  fournisseur:"Blanchisserie" },
  { id:5,  nom:"Flutes à champagne (boite 24)",         categorie:"Vaisselle",   pole:"cocktail",   qty:6,   unite:"boite",  seuil:3,  prixAchat:38,  fournisseur:"Pro Hôtel" },
  { id:6,  nom:"Verrines apéro (boite 100)",            categorie:"Vaisselle",   pole:"cocktail",   qty:4,   unite:"boite",  seuil:2,  prixAchat:18,  fournisseur:"Pro Hôtel" },
  { id:7,  nom:"Film alimentaire 300m",                 categorie:"Consommable", pole:"livraison",  qty:5,   unite:"u",      seuil:2,  prixAchat:24,  fournisseur:"Metro" },
  { id:8,  nom:"Barquettes aluminium 1400ml (boite 50)",categorie:"Consommable", pole:"livraison",  qty:6,   unite:"boite",  seuil:3,  prixAchat:12,  fournisseur:"Metro" },
  { id:9,  nom:"Sacs isothermes livraison",             categorie:"Logistique",  pole:"livraison",  qty:8,   unite:"u",      seuil:4,  prixAchat:18,  fournisseur:"Gilac" },
  { id:10, nom:"Beurre AOP Charentes (1kg)",            categorie:"Matières premières",pole:"mariage",qty:12,unite:"kg",   seuil:4,  prixAchat:9.5, fournisseur:"Metro" },
  { id:11, nom:"Foie gras canard entier (conserve 400g)",categorie:"Matières premières",pole:"mariage",qty:8,unite:"u",   seuil:3,  prixAchat:28,  fournisseur:"Rougié" },
  { id:12, nom:"Champagne Brut (caisse 6 btl)",        categorie:"Boissons",    pole:"cocktail",   qty:4,   unite:"caisse", seuil:2,  prixAchat:72,  fournisseur:"Négociant" },
];
export const initFactures = [
  { id:"F-2025-031", client:1, pole:"mariage",    montant:5760,  emise:"2025-07-15", echeance:"2025-08-15", statut:"En attente", desc:"Acompte 40% — Mariage Beaumont 28 sept." },
  { id:"F-2025-032", client:2, pole:"entreprise", montant:2720,  emise:"2025-07-20", echeance:"2025-08-20", statut:"En attente", desc:"Acompte 40% — Séminaire Airbus 15 sept." },
  { id:"F-2025-033", client:5, pole:"cocktail",   montant:980,   emise:"2025-07-26", echeance:"2025-08-10", statut:"En attente", desc:"Cocktail recrutement Dupont & Associés" },
  { id:"F-2025-034", client:6, pole:"livraison",  montant:480,   emise:"2025-07-22", echeance:"2025-08-05", statut:"Payée",      desc:"Plateaux repas 4 semaines M. Renaud" },
];
export const initArchives = [
  { id:101, pole:"mariage", nom:"Mariage Leroy — 220 couverts, Château Escalquens", client:1, dateDebut:"2025-06-07", dateFin:"2025-06-07", montant:17600, heuresSaisies:28, responsable:"Lucas", adresse:"Château Escalquens 31750", desc:"Dîner assis 220 + cocktail 280 personnes. Nuit de 19h à 3h.", bilan:"Soirée parfaite. Témoignages positifs. 3 contacts chauds générés.", photos:[], docs:[{nom:"Menu final signé.pdf",type:"plan",url:""},{nom:"Facture F-2025-018.pdf",type:"facture",url:""}], accesPosteur:null, sav:false, notesSav:"", avancement:100 },
];
export const initAO = [
  { id:1, titre:"Restauration événementielle — Grand Toulouse", donneur:"Métropole Toulouse", montantEstime:40000, dateLimite:"2025-10-01", statut:"Analyse", description:"Marché traiteur événements officiels Métropole Toulouse 2026.", notes:"Dossier à monter. Références exigées.", pieces:{dc1:false,dc2:false,kbis:true,rc:true,urssaf:false,fisc:false,memo:false,refs:true,devis:false,assur:false} },
];
export const initDevis = [
  { id:1, numero:"DEV-2025-001", client:1, statut:"Accepté", dateCreation:"2025-07-15", dateValidite:"2025-08-15", objet:"Mariage Beaumont — 180 couverts dîner + vin d'honneur 220", notes:"Acompte 40% commande. Solde J-7.", lignes:[{id:1,desc:"Vin d'honneur 220pp — canapés 8 pièces + boissons 2h",qte:220,unite:"pp",prixUnit:24,tva:20},{id:2,desc:"Dîner assis 180pp — menu 4 plats avec vins",qte:180,unite:"pp",prixUnit:68,tva:20},{id:3,desc:"Service + personnel (8 serveurs × 8h)",qte:64,unite:"heure",prixUnit:22,tva:20},{id:4,desc:"Location matériel (vaisselle, linge, mobilier)",qte:1,unite:"forfait",prixUnit:1200,tva:20}] },
];
export const initCommandes3d = [
  { id:"SVC-2025-001", client:3, statut:"Payé",    datedemande:"2025-07-01", date:"2025-07-04", montant:1800, benefice:540, ville:"Colomiers", desc:"Cocktail 14 juillet mairie — 120 personnes, vin d'honneur 2h.", service:"Cocktail officiel" },
  { id:"SVC-2025-002", client:2, statut:"Payé",    datedemande:"2025-06-15", date:"2025-06-20", montant:2400, benefice:720, ville:"Colomiers", desc:"Buffet séminaire direction Airbus — 60 personnes déjeuner assis.", service:"Séminaire" },
  { id:"SVC-2025-003", client:5, statut:"Confirmé",datedemande:"2025-07-25", date:"2025-07-25", montant:980,  benefice:294, ville:"Toulouse",  desc:"Cocktail recrutement juillet — 40 personnes.", service:"Cocktail entreprise" },
];
export const initFluxInterpoles = [];
export const initEquipes = [
  { id:1, nom:"Brigade cuisine",        responsable:"Lucas Bernard",  membres:["Lucas Bernard","Emma Petit","Karim Diallo"], couleur:"#C8960A", poles:["mariage","cocktail"] },
  { id:2, nom:"Équipe événementielle",  responsable:"Sophie Roux",    membres:["Sophie Roux","Paul Martin"],                 couleur:"#4A6A9A", poles:["entreprise","livraison"] },
];
export const chantiersMap = [
  { id:1, nom:"Mariage Beaumont — Château Mamont", adresse:"Château de Mamont, 31600 Muret",    lat:43.4671, lng:1.3350, statut:"Planifié", pole:"mariage" },
  { id:4, nom:"Festival Festiv 31",                adresse:"Parc de la mairie, 31000 Toulouse", lat:43.6047, lng:1.4442, statut:"Planifié", pole:"cocktail" },
];
export const initPoseurs = [
  { id:1, token:"TECH-001", nom:"Lucas Bernard", role:"Chef traiteur",      email:"l.bernard@traiteur.fr", tel:"06 50 60 70 01", avatar:"LB", couleur:"#C8960A", chantiers:[1,3,4], stats:{chantiersFaits:62,caGenere:148000,savOuverts:0,noteMoyenne:5.0} },
  { id:2, token:"TECH-002", nom:"Sophie Roux",   role:"Responsable événements",email:"s.roux@traiteur.fr", tel:"06 50 60 70 02", avatar:"SR", couleur:"#4A6A9A", chantiers:[2,6],   stats:{chantiersFaits:38,caGenere:88000, savOuverts:0,noteMoyenne:4.9} },
  { id:3, token:"TECH-003", nom:"Emma Petit",    role:"Cuisinière",           email:"e.petit@traiteur.fr",  tel:"06 50 60 70 03", avatar:"EP", couleur:"#8A3A6A", chantiers:[1,4],   stats:{chantiersFaits:44,caGenere:62000, savOuverts:0,noteMoyenne:4.8} },
  { id:4, token:"TECH-004", nom:"Paul Martin",   role:"Livreur / Serveur",    email:"p.martin@traiteur.fr", tel:"06 50 60 70 04", avatar:"PM", couleur:"#3A8A5A", chantiers:[5,6],   stats:{chantiersFaits:28,caGenere:22000, savOuverts:0,noteMoyenne:4.9} },
  { id:5, token:"TECH-005", nom:"Chloé Faure",   role:"Admin / Devis",        email:"c.faure@traiteur.fr",  tel:"06 50 60 70 05", avatar:"CF", couleur:"#8A7A2A", chantiers:[],       stats:{chantiersFaits:0, caGenere:0,     savOuverts:0,noteMoyenne:5.0} },
];
export const services = [
  { id:1, nom:"Cocktail dinatoire (par pers.)",   pole:"cocktail",   tarif:28,  unite:"pp",     desc:"Canapés 8 pièces + boissons 2h" },
  { id:2, nom:"Dîner assis menu 3 plats",         pole:"mariage",    tarif:58,  unite:"pp",     desc:"Hors service et location matériel" },
  { id:3, nom:"Dîner assis menu 4 plats",         pole:"mariage",    tarif:72,  unite:"pp",     desc:"Hors service et location matériel" },
  { id:4, nom:"Buffet déjeuner travail",           pole:"entreprise", tarif:22,  unite:"pp",     desc:"Entrée + plat + dessert + boissons" },
  { id:5, nom:"Plateau repas livré",               pole:"livraison",  tarif:14,  unite:"plateau",desc:"Entrée + plat + dessert" },
  { id:6, nom:"Personnel de service",             pole:"mariage",    tarif:22,  unite:"heure",  desc:"Serveur qualifié" },
];
