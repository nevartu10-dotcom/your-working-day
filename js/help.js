// Built-in user manual: the "?" button in the top bar shows speech bubbles next to every function on the
// current screen. Bubbles follow their function while you scroll; changing screen (tab, subpage or card) closes help.
// Same behaviour as the Prepvoy app's help, styled for Valtra.
import { lang } from './i18n.js';

// [screen(s), selector, help key]. Screens: 'tabs' (top bar + tab bars, on every page), '<tab>/<sub>' pages,
// 'sheet' (any open card / form – selectors only match what that card contains).
const TARGETS = [
  ['tabs', '#btnHelp', 'helpBtn'], ['sheet', '.sheet-help', 'helpBtn'], ['tabs', '#btnNotif', 'notif'], ['tabs', '#btnProfile', 'profile'],
  ['tabs', '#subnav', 'subnav'], ['tabs', '#tabbar', 'tabbar'],
  // Today
  ['today/day', '[data-help="greeting"]', 'greeting'], ['today/day', '#setHome', 'setHome'], ['today/day', '[data-help="timers"]', 'timers'],
  ['today/day', '[data-help="weather"]', 'dayWeather'], ['today/day', '[data-help="routine"]', 'dayRoutine'], ['today/day', '[data-rt]', 'routineCheck'],
  ['today/day', '[data-help="todayTasks"]', 'dayTasks'], ['today/day', '#tAdd', 'newTask'], ['today/day', '[data-toggle]', 'taskCheck'],
  ['today/day', '[data-open]', 'taskOpen'], ['today/day', '[data-help="reminders"]', 'dayReminders'], ['today/day', '[data-rdone]', 'reminderDone'],
  ['today/day', '[data-help="service"]', 'dayService'], ['today/day', '[data-help="fences"]', 'dayFences'], ['today/day', '[data-help="markets"]', 'dayMarkets'],
  ['today/day', '[data-help="news"]', 'news'], ['today/day', '[data-help="summary"]', 'summary'], ['today/day', '#goInv', 'goInv'],
  ['today/reminders', '[data-rd]', 'reminderCheck'], ['today/reminders', '[data-re]', 'reminderOpen'], ['today/reminders', '#rAdd', 'reminderAdd'],
  ['today/routines', '[data-mv]', 'routineMove'], ['today/routines', '[data-del]', 'routineDel'], ['today/routines', 'form[data-add]', 'routineAdd'],
  // My farm
  ['farm/map', '#fDraw', 'drawField'], ['farm/map', '#fImpl', 'setImpl'], ['farm/map', '#fFence', 'toFence'], ['farm/map', '#fMe', 'myLoc'],
  ['farm/map', '.leaflet-control-layers', 'layers'], ['farm/map', '#fmap', 'farmMap'],
  ['farm/fields', '[data-f]', 'fieldOpen'], ['farm/fields', '#fAdd', 'fieldAdd'],
  ['farm/tractors', '[data-m]', 'machineOpen'], ['farm/tractors', '#mAdd', 'tractorAdd'],
  ['farm/implements', '[data-m]', 'machineOpen'], ['farm/implements', '#mAdd', 'implAdd'],
  ['farm/find', '#fsel', 'findSel'], ['farm/find', '[data-help="compass"]', 'compass'], ['farm/find', '#navBtn', 'findNav'],
  ['farm/find', '#showMap', 'findMap'], ['farm/find', '#cmp', 'compassOn'], ['farm/find', '#toMap', 'setImpl'],
  ['farm/training', '[data-c]', 'course'], ['farm/training', '[data-help="certs"]', 'certs'],
  // Tasks
  ['tasks/list', '[data-f]', 'taskFilter'], ['tasks/list', '[data-toggle]', 'taskCheck'], ['tasks/list', '[data-open]', 'taskOpen'], ['tasks/list', '#addTask', 'newTask'],
  ['tasks/map', '#tAdd', 'taskHere'], ['tasks/map', '#tmap', 'taskMap'],
  // Weather
  ['weather/now', '#wmap', 'wxMap'], ['weather/forecast', '#wmap', 'wxMap'], ['weather/spray', '#wmap', 'wxMap'],
  ['weather/now', '#wMe', 'wxMe'], ['weather/forecast', '#wMe', 'wxMe'], ['weather/spray', '#wMe', 'wxMe'],
  ['weather/now', '[data-help="wxNow"]', 'wxNow'], ['weather/now', '[data-help="wxRain"]', 'wxRain'], ['weather/now', '[data-help="wxNext"]', 'wxNext'],
  ['weather/forecast', '[data-help="wx7"]', 'wx7'], ['weather/forecast', '[data-help="wx24"]', 'wx24'], ['weather/spray', '[data-help="wxSpray"]', 'wxSpray'],
  // Invoicing
  ['invoicing/invoices', '#toCo', 'toCompany'], ['invoicing/invoices', '[data-help="invStats"]', 'invStats'], ['invoicing/invoices', '[data-help="invReady"]', 'invReady'],
  ['invoicing/invoices', '[data-inv]', 'invCreate'], ['invoicing/invoices', '[data-view]', 'invOpen'],
  ['invoicing/prices', '[data-help="jobs"]', 'jobs'], ['invoicing/prices', '#jAdd', 'jobAdd'], ['invoicing/prices', '[data-help="materials"]', 'materials'], ['invoicing/prices', '#mAdd', 'matAdd'],
  ['invoicing/customers', '[data-c]', 'custOpen'], ['invoicing/customers', '#cAdd', 'custAdd'],
  ['invoicing/company', '.field:has([name=name])', 'coName'], ['invoicing/company', '.field:has([name=businessId])', 'coId'],
  ['invoicing/company', '.field:has([name=iban])', 'coIban'], ['invoicing/company', '.field:has([name=vat])', 'coVat'],
  ['invoicing/company', '.field:has([name=dueDays])', 'coDue'], ['invoicing/company', '.field:has([name=nextNumber])', 'coNext'],
  // Geofence
  ['geofence/map', '#gCircle', 'gCircle'], ['geofence/map', '#gPoly', 'gPoly'], ['geofence/map', '#gMe', 'myLoc'], ['geofence/map', '#gmap', 'gMap'],
  ['geofence/areas', '#gPerm', 'gPerm'], ['geofence/areas', '[data-g]', 'gOpen'], ['geofence/areas', '[data-act]', 'gActive'], ['geofence/areas', '#toMap', 'gAdd'],
  ['geofence/log', '#gPerm', 'gPerm'], ['geofence/log', '.list .item', 'gLog'], ['geofence/log', '#clr', 'gClear'],
  // Service
  ['fleet/service', '[data-help="hours"]', 'svcHours'], ['fleet/service', '[data-s]', 'svcOpen'], ['fleet/service', '[data-done]', 'svcDone'],
  ['fleet/service', '#toFarm', 'addMachineFirst'], ['fleet/service', '#sAdd', 'svcAdd'],
  ['fleet/fuel', '[data-help="fuelStats"]', 'fuelStats'], ['fleet/fuel', '[data-help="lph"]', 'lph'], ['fleet/fuel', '[data-f]', 'fuelOpen'], ['fleet/fuel', '#fAdd', 'fuelAdd'],
  ['fleet/parts', '[data-help="shop"]', 'shop'], ['fleet/parts', '#editShop', 'shopEdit'], ['fleet/parts', '[data-help="partsList"]', 'partsList'],
  ['fleet/parts', '#pAdd', 'partAdd'], ['fleet/parts', '#mailDealer', 'mailDealer'], ['fleet/parts', '#editDealer', 'dealerEdit'], ['fleet/parts', '[data-help="fleetInfo"]', 'fleetInfo'],
  // Prices
  ['market/markets', '#setKey', 'mktSetup'], ['market/markets', '#refresh', 'mktRefresh'], ['market/markets', '[data-help="updated"]', 'mktUpdated'],
  ['market/markets', '[data-m]', 'mktCard'], ['market/markets', '#keyBtn', 'mktSettings'],
  ['market/myprices', '[data-p]', 'myPrice'], ['market/myprices', '#addC', 'addCommodity'],
  // Places
  ['places/map', '#pAdd', 'placeAddMap'], ['places/map', '#pMe', 'myLoc'], ['places/map', '#pmap', 'placesMap'],
  ['places/list', '[data-p]', 'placeOpen'], ['places/list', '.list a.btn', 'placeNav'], ['places/list', '#hereAdd', 'placeHere'], ['places/list', '#mapAdd', 'placeAddMap'],
  // Logbook
  ['logbook/hours', '#clock', 'clock'], ['logbook/hours', '[data-help="hoursStats"]', 'hoursStats'], ['logbook/hours', '[data-h]', 'hoursOpen'],
  ['logbook/hours', '#hAdd', 'hoursAdd'], ['logbook/hours', '#hCsv', 'csv'],
  ['logbook/spray', '[data-s]', 'sprayOpen'], ['logbook/spray', '#sAdd', 'sprayAdd'], ['logbook/spray', '#sCsv', 'csv'],
  ['logbook/notes', '#nf', 'noteAdd'], ['logbook/notes', '[data-del]', 'noteDel'],

  // ---- Cards / forms (open sheet) ----
  // Profile
  ['sheet', '#pf .field:has([name=name])', 'pName'], ['sheet', '#pf .field:has([name=birthday])', 'pBirth'], ['sheet', '#pf .field:has([name=gender])', 'pGender'],
  ['sheet', '#pf .field:has([name=address])', 'pAddress'], ['sheet', '#pf .field:has([name=lang])', 'pLang'], ['sheet', '#pfTabs', 'pTabs'],
  ['sheet', '#pfExport', 'pExport'], ['sheet', '#pfImport', 'pImport'], ['sheet', '#pfReset', 'pReset'],
  // Notifications
  ['sheet', '#nPerm', 'nPerm'], ['sheet', '#nClear', 'nClear'],
  // Task card
  ['sheet', '#tf .field:has([name=title])', 'tTitle'], ['sheet', '#tf .grid2:has([name=date])', 'tDate'], ['sheet', '#tf [name=doneFlag]', 'tDone'],
  ['sheet', '#tf .field:has([name=fieldId])', 'tField'], ['sheet', '#tfPick', 'tPick'], ['sheet', '#tfHere', 'tHere'],
  ['sheet', '#tf .field:has([name=customerId])', 'tCustomer'], ['sheet', '#tf .field:has([name=jobId])', 'tJob'],
  ['sheet', '#tf .field:has([name=qty])', 'tQty'], ['sheet', '#tf .field:has([name=areaHa])', 'tArea'], ['sheet', '#tmBtn', 'tTimer'],
  ['sheet', '#addMat', 'tMaterials'], ['sheet', '#tfInvoice', 'tInvoice'], ['sheet', '#tfDel', 'delete'],
  // Field / machine
  ['sheet', '#ff .field:has([name=code])', 'fCode'], ['sheet', '#ffDraw', 'fDraw'], ['sheet', '#ff .field:has([name=areaHa])', 'fArea'],
  ['sheet', '#mf .field:has([name=hours])', 'mHours'], ['sheet', '#mfPick', 'mPick'], ['sheet', '#mfHere', 'mHere'], ['sheet', '#mfSvc', 'mSvc'], ['sheet', '#mfParts', 'mParts'],
  ['sheet', '#ffDel', 'delete'], ['sheet', '#mfDel', 'delete'],
  // Invoicing cards
  ['sheet', '#ivCopy', 'ivCopy'], ['sheet', '#ivPrint', 'ivPrint'], ['sheet', '#ivPaid', 'ivPaid'], ['sheet', '#ivDel', 'ivDel'], ['sheet', '#sheet a.btn[href^="mailto"]', 'ivMail'],
  ['sheet', '#jf .seg', 'jMode'], ['sheet', '#jf .field:has([name=price])', 'jPrice'],
  ['sheet', '#cf .field:has([name=einvoice])', 'cEinvoice'], ['sheet', '#cf .field:has([name=terms])', 'cTerms'],
  // Geofence
  ['sheet', '#gf .field:has([name=radius])', 'gRadius'], ['sheet', '#gf [name=onEnter]', 'gEnter'], ['sheet', '#gf [name=onExit]', 'gExit'],
  ['sheet', '#gf [name=active]', 'gActive'], ['sheet', '#gTest', 'gTest'],
  // Service / fuel / parts
  ['sheet', '#sf .field:has([name=intervalHours])', 'sInterval'], ['sheet', '#sf .field:has([name=lastHours])', 'sLast'],
  ['sheet', '#sf .field:has([name=product])', 'spProduct'], ['sheet', '#sf .field:has([name=dose])', 'spDose'],
  ['sheet', '#ff .field:has([name=liters])', 'fuLiters'], ['sheet', '#ff .field:has([name=hours])', 'fuHours'],
  ['sheet', '#pf .field:has([name=number])', 'paNumber'],
  // Reminder, hours, place, market
  ['sheet', '#rf .field:has([name=repeat])', 'rRepeat'], ['sheet', '#hf .grid3', 'hStartEnd'], ['sheet', '#plf .field:has([name=category])', 'plCat'],
  ['sheet', '#pe', 'pePrice'], ['sheet', '[data-r]', 'range'], ['sheet', '#kf .field:has([name=serverUrl])', 'kServer'], ['sheet', '#kf .field:has([name=key])', 'kKey'],
  // Training
  ['sheet', '#next', 'lessonNext'], ['sheet', '#qz', 'quiz'], ['sheet', '#pr', 'certPrint'],
];

const H = {
  helpBtn: ['Help on/off. Shows what each function on this screen does.', 'Ohje päälle/pois. Näyttää, mitä tämän näkymän toiminnot tekevät.'],
  notif: ['Notifications: service due, reminders, geofence alarms and new certificates. The red number shows unread ones.', 'Ilmoitukset: huollot, muistutukset, geoaitahälytykset ja uudet todistukset. Punainen numero kertoo lukemattomat.'],
  profile: ['Profile & settings: your details, language, which tabs are shown, and data backup.', 'Profiili ja asetukset: tietosi, kieli, näytettävät välilehdet ja varmuuskopio.'],
  subnav: ['Subpages of this tab. Swipe sideways to see all.', 'Tämän välilehden alasivut. Pyyhkäise sivuttain nähdäksesi kaikki.'],
  tabbar: ['Main tabs. Swipe sideways for more. Hide tabs you don\'t need in the profile.', 'Päävälilehdet. Pyyhkäise sivuttain nähdäksesi lisää. Piilota tarpeettomat profiilissa.'],
  greeting: ['Today\'s date. Sunrise and sunset appear below once the weather has loaded.', 'Päivämäärä. Auringonnousu ja -lasku näkyvät alla, kun sää on latautunut.'],
  setHome: ['Add your home address so weather and news work without GPS.', 'Lisää kotiosoite, jotta sää ja uutiset toimivat ilman GPS:ää.'],
  timers: ['Tasks whose work timer is running. Tap to open the task and stop the timer.', 'Tehtävät, joiden ajastin on käynnissä. Avaa tehtävä ja pysäytä ajastin napauttamalla.'],
  dayWeather: ['Weather where you are: rain over the last 3 days and when the next rain comes.', 'Sää sijainnissasi: sademäärä 3 vrk ajalta ja milloin seuraava sade tulee.'],
  dayRoutine: ['Morning checklist before 16:00, evening checklist after. Edit them in Routines.', 'Aamun tarkistuslista klo 16 asti, sen jälkeen illan lista. Muokkaa kohdassa Rutiinit.'],
  routineCheck: ['Tick a step when done. Ticks reset every day.', 'Rastita kohta, kun se on tehty. Rastit nollautuvat joka päivä.'],
  dayTasks: ['Tasks for today and any overdue ones.', 'Tämän päivän ja myöhässä olevat tehtävät.'],
  newTask: ['Create a new task.', 'Luo uusi tehtävä.'],
  taskCheck: ['Mark the task done or not done.', 'Merkitse tehtävä tehdyksi tai tekemättömäksi.'],
  taskOpen: ['Open the task card: field, location, materials, customer and invoice.', 'Avaa tehtäväkortti: lohko, sijainti, materiaalit, asiakas ja lasku.'],
  dayReminders: ['Reminders due today or earlier.', 'Tänään tai aiemmin erääntyneet muistutukset.'],
  reminderDone: ['Tick to mark the reminder done.', 'Kuittaa muistutus tehdyksi.'],
  dayService: ['Machines that need service now or soon.', 'Koneet, jotka tarvitsevat huoltoa nyt tai pian.'],
  dayFences: ['Number of geofences being watched right now.', 'Valvottavien geoaitojen määrä.'],
  dayMarkets: ['Today\'s market prices. Open Prices for 12-month curves.', 'Päivän markkinahinnat. Avaa Hinnat nähdäksesi 12 kk käyrät.'],
  news: ['Farming news for your home country. Tap a headline to read it.', 'Maatalousuutiset kotimaastasi. Avaa uutinen napauttamalla otsikkoa.'],
  summary: ['Today in numbers: tasks done, hours worked and work not yet invoiced.', 'Päivä lukuina: tehdyt tehtävät, työtunnit ja laskuttamaton työ.'],
  goInv: ['Go to Invoicing to bill the finished work.', 'Siirry laskutukseen laskuttamaan valmiit työt.'],
  reminderCheck: ['Mark done. Repeating reminders move to their next date.', 'Kuittaa tehdyksi. Toistuvat muistutukset siirtyvät seuraavaan päivään.'],
  reminderOpen: ['Edit or delete the reminder.', 'Muokkaa tai poista muistutus.'],
  reminderAdd: ['Add a reminder. It pops up as an alarm at the set time while the app is open.', 'Lisää muistutus. Se hälyttää asetettuna aikana, kun sovellus on auki.'],
  routineMove: ['Move the step up or down.', 'Siirrä kohtaa ylös tai alas.'],
  routineDel: ['Remove the step.', 'Poista kohta.'],
  routineAdd: ['Type a new step and tap + to add it.', 'Kirjoita uusi kohta ja lisää se +:lla.'],
  drawField: ['Draw a field: tap its corners on the map, then Done. The area is calculated in hectares.', 'Piirrä lohko: napauta kulmat kartalle ja paina Valmis. Pinta-ala lasketaan hehtaareina.'],
  setImpl: ['Mark on the map where a tractor or implement was left.', 'Merkitse kartalle, mihin traktori tai työkone jäi.'],
  toFence: ['Open geofences to set alarm areas.', 'Avaa geoaidat hälytysalueiden asettamiseksi.'],
  myLoc: ['Centre the map on your location.', 'Keskitä kartta sijaintiisi.'],
  layers: ['Switch between map and satellite view.', 'Vaihda kartta- ja satelliittinäkymän välillä.'],
  farmMap: ['Your fields (red), machines and saved places. Tap a field or pin for details.', 'Lohkosi (punaiset), koneet ja tallennetut paikat. Napauta lohkoa tai merkkiä nähdäksesi tiedot.'],
  fieldOpen: ['Open the field to edit name, crop, field ID or draw it on the map.', 'Avaa lohko muokataksesi nimeä, kasvia, lohkotunnusta tai piirtääksesi sen kartalle.'],
  fieldAdd: ['Add a field.', 'Lisää lohko.'],
  machineOpen: ['Open the machine: details, location, service and spare parts.', 'Avaa kone: tiedot, sijainti, huolto ja varaosat.'],
  tractorAdd: ['Add a tractor.', 'Lisää traktori.'], implAdd: ['Add an implement.', 'Lisää työkone.'],
  findSel: ['Choose which machine to find.', 'Valitse etsittävä kone.'],
  compass: ['The arrow points to the machine; the distance is shown below.', 'Nuoli osoittaa koneeseen; etäisyys näkyy alla.'],
  findNav: ['Turn-by-turn directions in Google Maps.', 'Reittiohjeet Google Mapsissa.'],
  findMap: ['Show the machine on the farm map.', 'Näytä kone tilan kartalla.'],
  compassOn: ['iPhone: allow the compass so the arrow turns with you.', 'iPhone: salli kompassi, jotta nuoli kääntyy mukanasi.'],
  course: ['Open a course: read the lessons and pass the quiz to get a certificate.', 'Avaa kurssi: lue oppitunnit ja läpäise visa saadaksesi todistuksen.'],
  certs: ['Your certificates. Tap one to view or print it.', 'Todistuksesi. Avaa tai tulosta napauttamalla.'],
  taskFilter: ['Filter the list: open, today, done, ready to invoice or all.', 'Suodata lista: avoimet, tänään, tehdyt, laskutettavat tai kaikki.'],
  taskHere: ['Tap a point on the map to create a task there.', 'Napauta karttaa luodaksesi tehtävän siihen kohtaan.'],
  taskMap: ['Tasks as pins: red = open, grey = done, white = invoiced.', 'Tehtävät merkkeinä: punainen = avoin, harmaa = tehty, valkoinen = laskutettu.'],
  wxMap: ['Tap anywhere on the map to get the weather for that spot.', 'Napauta karttaa missä tahansa saadaksesi sen kohdan sään.'],
  wxMe: ['Weather at your current location.', 'Sää nykyisessä sijainnissasi.'],
  wxNow: ['Current weather: temperature, wind, gusts and humidity.', 'Nykyinen sää: lämpötila, tuuli, puuskat ja kosteus.'],
  wxRain: ['Rain over the last 3 days, day by day.', 'Sademäärä 3 viime päivältä päivittäin.'],
  wxNext: ['When the first rain is expected within the next 3 days.', 'Milloin ensimmäinen sade on odotettavissa seuraavan 3 vrk aikana.'],
  wx7: ['7-day forecast with rain amounts and wind.', '7 päivän ennuste sademäärineen ja tuulineen.'],
  wx24: ['Hour-by-hour forecast. Swipe sideways.', 'Tuntiennuste. Pyyhkäise sivuttain.'],
  wxSpray: ['Spraying conditions for the next 48 hours, based on wind, temperature and rain.', 'Ruiskutusolosuhteet 48 tunnin ajalle tuulen, lämpötilan ja sateen perusteella.'],
  toCompany: ['Fill in your company and bank details first – they appear on invoices.', 'Täytä ensin yrityksesi ja pankkitietosi – ne näkyvät laskuissa.'],
  invStats: ['Ready to invoice, open invoices and overdue invoices.', 'Laskutusvalmiit, avoimet ja myöhässä olevat laskut.'],
  invReady: ['Finished tasks grouped by customer, ready to invoice.', 'Valmiit tehtävät asiakkaittain laskutettavaksi.'],
  invCreate: ['Create one invoice from all these tasks and send it by email.', 'Luo yksi lasku näistä tehtävistä ja lähetä se sähköpostilla.'],
  invOpen: ['Open the invoice: email, copy, print/PDF or mark paid.', 'Avaa lasku: sähköposti, kopiointi, tulostus/PDF tai maksetuksi merkintä.'],
  jobs: ['Jobs you invoice and how: per unit, by area (ha) or by time (h). Tap to edit price.', 'Laskutettavat työt ja peruste: kappale, pinta-ala (ha) tai aika (h). Muokkaa hintaa napauttamalla.'],
  jobAdd: ['Add a job to invoice.', 'Lisää laskutettava työ.'],
  materials: ['Materials and their prices, e.g. bales. Counted on the task card.', 'Materiaalit hintoineen, esim. paalit. Määrä kirjataan tehtäväkortille.'],
  matAdd: ['Add a material.', 'Lisää materiaali.'],
  custOpen: ['Open the customer: contact, address and invoicing details.', 'Avaa asiakas: yhteystiedot, osoite ja laskutustiedot.'],
  custAdd: ['Add a customer.', 'Lisää asiakas.'],
  coName: ['Your company name on invoices.', 'Yrityksesi nimi laskuissa.'], coId: ['Business ID (Y-tunnus).', 'Y-tunnus.'],
  coIban: ['Bank account where customers pay.', 'Tili, jolle asiakkaat maksavat.'], coVat: ['VAT % added on top of prices.', 'Hintoihin lisättävä ALV %.'],
  coDue: ['Default payment term in days.', 'Oletusmaksuaika päivinä.'], coNext: ['Number for the next invoice.', 'Seuraavan laskun numero.'],
  gCircle: ['Tap the map for the centre of a round alarm area, then set its radius.', 'Napauta karttaa ympyräalueen keskipisteeksi ja aseta säde.'],
  gPoly: ['Draw an alarm area by tapping its corners.', 'Piirrä hälytysalue napauttamalla sen kulmat.'],
  gMap: ['Your alarm areas (white). Tap one to edit it.', 'Hälytysalueesi (valkoiset). Muokkaa napauttamalla.'],
  gPerm: ['Allow notifications so alarms also show when the screen is off.', 'Salli ilmoitukset, jotta hälytykset näkyvät myös näytön ollessa pois.'],
  gOpen: ['Edit the area: name, alarm on entering and/or exiting.', 'Muokkaa aluetta: nimi, hälytys saapuessa ja/tai poistuessa.'],
  gActive: ['Switch the alarm for this area on or off.', 'Kytke alueen hälytys päälle tai pois.'],
  gAdd: ['Add a new area on the map.', 'Lisää uusi alue kartalla.'],
  gLog: ['When you entered or left each area.', 'Milloin saavuit alueille tai poistuit niiltä.'], gClear: ['Clear the event log.', 'Tyhjennä tapahtumat.'],
  svcHours: ['Update engine hours here – service reminders count from them.', 'Päivitä käyttötunnit tähän – huoltomuistutukset lasketaan niistä.'],
  svcOpen: ['Edit the service item and its interval.', 'Muokkaa huoltokohdetta ja huoltoväliä.'],
  svcDone: ['Mark serviced today. The next service is counted from now.', 'Merkitse huolletuksi tänään. Seuraava huolto lasketaan tästä.'],
  addMachineFirst: ['Add your machines first under My farm.', 'Lisää ensin koneesi kohdassa Tilani.'],
  svcAdd: ['Add a service reminder by engine hours and/or days.', 'Lisää huoltomuistutus käyttötuntien ja/tai päivien mukaan.'],
  fuelStats: ['Litres, cost and fill-ups this year.', 'Litrat, kustannus ja tankkaukset tänä vuonna.'],
  lph: ['Average fuel use per hour, from fill-ups with engine hours.', 'Keskikulutus tunnissa käyttötunnein kirjatuista tankkauksista.'],
  fuelOpen: ['Edit or delete the fill-up.', 'Muokkaa tai poista tankkaus.'], fuelAdd: ['Log a fill-up.', 'Kirjaa tankkaus.'],
  shop: ['Open the spare parts webshop.', 'Avaa varaosaverkkokauppa.'], shopEdit: ['Change the webshop address.', 'Vaihda verkkokaupan osoite.'],
  partsList: ['Your list of needed parts.', 'Lista tarvittavista osista.'], partAdd: ['Add a part to the list.', 'Lisää osa listalle.'],
  mailDealer: ['Email the parts list to your dealer, with machine serial numbers.', 'Lähetä osalista jälleenmyyjälle sähköpostilla koneiden sarjanumeroineen.'],
  dealerEdit: ['Set your dealer\'s email address.', 'Aseta jälleenmyyjän sähköposti.'],
  fleetInfo: ['Your machines with serial numbers for parts lookup.', 'Koneesi sarjanumeroineen osien hakua varten.'],
  mktSetup: ['Connect the market price service.', 'Yhdistä markkinahintapalvelu.'], mktRefresh: ['Fetch the latest prices now.', 'Hae uusimmat hinnat nyt.'],
  mktUpdated: ['When prices were last fetched.', 'Milloin hinnat haettiin viimeksi.'],
  mktCard: ['Latest settlement price, daily change and 12-month curve. Tap for a bigger chart.', 'Viimeisin päätöshinta, päivämuutos ja 12 kk käyrä. Napauta nähdäksesi isomman kaavion.'],
  mktSettings: ['Price server and API key settings.', 'Hintapalvelimen ja API-avaimen asetukset.'],
  myPrice: ['Your own price list, e.g. offers from your buyer. Tap to add a price.', 'Oma hintaseurantasi, esim. ostajan tarjoukset. Lisää hinta napauttamalla.'],
  addCommodity: ['Add a product to follow.', 'Lisää seurattava tuote.'],
  placeAddMap: ['Tap the map to save an important place.', 'Napauta karttaa tallentaaksesi tärkeän paikan.'],
  placesMap: ['Your saved places. Tap a pin to navigate or edit.', 'Tallennetut paikat. Napauta merkkiä navigoidaksesi tai muokataksesi.'],
  placeOpen: ['Edit the place.', 'Muokkaa paikkaa.'], placeNav: ['Navigate to the place.', 'Navigoi paikkaan.'],
  placeHere: ['Save where you are standing now.', 'Tallenna nykyinen sijaintisi.'],
  clock: ['Start or stop your working day. The time is logged automatically.', 'Aloita tai lopeta työpäivä. Aika kirjataan automaattisesti.'],
  hoursStats: ['Hours this week and month.', 'Tunnit tällä viikolla ja kuussa.'], hoursOpen: ['Edit the entry.', 'Muokkaa merkintää.'],
  hoursAdd: ['Add hours by hand.', 'Lisää tunnit käsin.'], csv: ['Download as a CSV file for Excel.', 'Lataa CSV-tiedostona Exceliin.'],
  sprayOpen: ['Edit the spray record.', 'Muokkaa ruiskutusmerkintää.'], sprayAdd: ['Record a plant protection treatment.', 'Kirjaa kasvinsuojelukäsittely.'],
  noteAdd: ['Write a note and save it.', 'Kirjoita muistiinpano ja tallenna.'], noteDel: ['Delete the note.', 'Poista muistiinpano.'],
  pName: ['Your name, used in greetings and certificates.', 'Nimesi tervehdyksissä ja todistuksissa.'],
  pBirth: ['Your birthday.', 'Syntymäpäiväsi.'], pGender: ['Optional.', 'Vapaaehtoinen.'],
  pAddress: ['Home address: weather and news use it when GPS is off.', 'Kotiosoite: sää ja uutiset käyttävät sitä, kun GPS ei ole päällä.'],
  pLang: ['App language.', 'Sovelluksen kieli.'],
  pTabs: ['Untick features you don\'t need – their tab and functions are hidden. Data is kept.', 'Poista rasti tarpeettomista toiminnoista – välilehti ja toiminnot piilotetaan. Tiedot säilyvät.'],
  pExport: ['Save all your data to a file.', 'Tallenna kaikki tietosi tiedostoon.'], pImport: ['Restore data from a backup file.', 'Palauta tiedot varmuuskopiosta.'],
  pReset: ['Erase all data from this phone.', 'Poista kaikki tiedot tästä puhelimesta.'],
  nPerm: ['Allow notifications so alarms show also in the background.', 'Salli ilmoitukset, jotta hälytykset näkyvät myös taustalla.'], nClear: ['Clear all notifications.', 'Tyhjennä ilmoitukset.'],
  tTitle: ['What the task is.', 'Mikä tehtävä on.'], tDate: ['When it is planned.', 'Milloin se on suunniteltu.'], tDone: ['Tick when the work is done.', 'Rastita, kun työ on tehty.'],
  tField: ['Which field the work is on. Area-based jobs use its hectares.', 'Millä lohkolla työ tehdään. Pinta-alatöissä käytetään sen hehtaareja.'],
  tPick: ['Pick the task location on the map.', 'Valitse tehtävän sijainti kartalta.'], tHere: ['Use your current location.', 'Käytä nykyistä sijaintiasi.'],
  tCustomer: ['Who the work is for.', 'Kenelle työ tehdään.'], tJob: ['Which job and price to invoice.', 'Mikä työ ja hinta laskutetaan.'],
  tQty: ['How many units were done.', 'Montako yksikköä tehtiin.'], tArea: ['Area worked. Empty = the field\'s area.', 'Käsitelty ala. Tyhjä = lohkon pinta-ala.'],
  tTimer: ['Start/stop a timer for time-based jobs.', 'Käynnistä/pysäytä ajastin aikaperusteisille töille.'],
  tMaterials: ['Add materials produced or used, e.g. 40 round bales.', 'Lisää tuotetut tai käytetyt materiaalit, esim. 40 pyöröpaalia.'],
  tInvoice: ['Create the invoice and open an email to the customer.', 'Luo lasku ja avaa sähköposti asiakkaalle.'],
  delete: ['Delete permanently.', 'Poista pysyvästi.'],
  fCode: ['Official field ID, if you use one.', 'Virallinen lohkotunnus, jos käytössä.'], fDraw: ['Draw or redraw the field on the map.', 'Piirrä lohko kartalle tai uudelleen.'],
  fArea: ['Field area in hectares.', 'Lohkon pinta-ala hehtaareina.'],
  mHours: ['Current engine hours for service reminders.', 'Nykyiset käyttötunnit huoltomuistutuksia varten.'],
  mPick: ['Mark where the machine is on the map.', 'Merkitse koneen paikka kartalle.'], mHere: ['Save your current spot as the machine\'s location.', 'Tallenna nykyinen sijaintisi koneen paikaksi.'],
  mSvc: ['Service reminders for this machine.', 'Tämän koneen huoltomuistutukset.'], mParts: ['Add spare parts for this machine.', 'Lisää varaosia tälle koneelle.'],
  ivMail: ['Open an email to the customer with the invoice.', 'Avaa sähköposti asiakkaalle laskun kanssa.'], ivCopy: ['Copy the invoice text.', 'Kopioi laskun teksti.'],
  ivPrint: ['Print or save as PDF.', 'Tulosta tai tallenna PDF:ksi.'], ivPaid: ['Mark the invoice paid or open.', 'Merkitse lasku maksetuksi tai avoimeksi.'],
  ivDel: ['Delete the invoice; its tasks become uninvoiced again.', 'Poista lasku; sen tehtävät palautuvat laskuttamattomiksi.'],
  jMode: ['Invoice per unit, by area (ha) or by time (h).', 'Laskuta kappaleittain, pinta-alan (ha) tai ajan (h) mukaan.'], jPrice: ['Price without VAT.', 'Hinta ilman ALV:ta.'],
  cEinvoice: ['Customer\'s e-invoice address and operator.', 'Asiakkaan verkkolaskuosoite ja välittäjä.'], cTerms: ['Payment term for this customer.', 'Asiakkaan maksuehto.'],
  gRadius: ['Size of the round area in metres.', 'Ympyräalueen säde metreinä.'], gEnter: ['Alarm when you come into the area.', 'Hälytys, kun saavut alueelle.'],
  gExit: ['Alarm when you leave the area.', 'Hälytys, kun poistut alueelta.'], gTest: ['Try what the alarm looks and sounds like.', 'Kokeile, miltä hälytys näyttää ja kuulostaa.'],
  sInterval: ['Service every N engine hours and/or days.', 'Huolto N käyttötunnin ja/tai päivän välein.'], sLast: ['When it was last done.', 'Milloin se tehtiin viimeksi.'],
  spProduct: ['Plant protection product used.', 'Käytetty kasvinsuojeluaine.'], spDose: ['Dose and what it was used against.', 'Annos ja käyttökohde.'],
  fuLiters: ['Litres filled.', 'Tankatut litrat.'], fuHours: ['Engine hours at fill-up – needed for l/h consumption.', 'Käyttötunnit tankatessa – tarvitaan l/h-kulutukseen.'],
  paNumber: ['Part number from the parts catalogue.', 'Osanumero varaosaluettelosta.'],
  rRepeat: ['Repeat daily, weekly or monthly.', 'Toista päivittäin, viikoittain tai kuukausittain.'],
  hStartEnd: ['Enter start and end – hours are calculated.', 'Anna alku ja loppu – tunnit lasketaan.'],
  plCat: ['Type of place; sets its map icon.', 'Paikan tyyppi; määrää karttamerkin.'],
  pePrice: ['Add today\'s price; it extends the trend line.', 'Lisää päivän hinta; se jatkaa trendiviivaa.'], range: ['Choose the time span of the chart.', 'Valitse kaavion aikaväli.'],
  kServer: ['Address of the Valtra price server.', 'Valtran hintapalvelimen osoite.'], kKey: ['Your own API Ninjas key, if no server is used.', 'Oma API Ninjas -avain, jos palvelinta ei käytetä.'],
  lessonNext: ['Next lesson; after the last one the quiz starts.', 'Seuraava oppitunti; viimeisen jälkeen alkaa visa.'],
  quiz: ['Answer all correctly to get the certificate.', 'Vastaa kaikkiin oikein saadaksesi todistuksen.'], certPrint: ['Print or save the certificate as PDF.', 'Tulosta tai tallenna todistus PDF:ksi.'],
  close: ['Close help', 'Sulje ohje'], title: ['Help', 'Ohje'],
};
const tx = k => (H[k] ? H[k][lang() === 'fi' ? 1 : 0] : k);

const GAP = 10, EDGE = 8;
let layer = null, screen = null, raf = 0, observer = null, focusKey = null;

const sheetOpen = () => !document.getElementById('sheet').hidden;
function currentScreen() {
  if (sheetOpen()) return 'sheet';
  const [, tab, sub] = (location.hash || '#/today/day').split('/');
  return `${tab || 'today'}/${sub || ''}`;
}
const onScreen = r => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const grow = (r, n) => ({ left: r.left - n, right: r.right + n, top: r.top - n, bottom: r.bottom + n });

function setPressed(on) { document.querySelectorAll('.help-btn').forEach(b => b.setAttribute('aria-pressed', String(on))); }
export const isHelpOpen = () => !!layer;
export function toggleHelp() { if (layer) closeHelp(); else openHelp(); }

function openHelp() {
  screen = currentScreen(); focusKey = null;
  layer = document.createElement('div');
  layer.className = 'help-layer';
  layer.setAttribute('role', 'region');
  layer.setAttribute('aria-label', tx('title'));
  layer.innerHTML = `<button class="help-close" type="button">${tx('close')} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
  layer.querySelector('.help-close').addEventListener('click', closeHelp);
  document.body.appendChild(layer);
  const tabs = document.getElementById('tabbar'), sub = document.getElementById('subnav');
  const bottom = screen === 'sheet' ? 12 : tabs.getBoundingClientRect().height + (sub.hidden ? 0 : sub.getBoundingClientRect().height) + 12;
  layer.querySelector('.help-close').style.bottom = `${bottom}px`;
  setPressed(true);
  document.body.classList.add('help-open');
  addEventListener('scroll', schedule, true);
  addEventListener('resize', schedule);
  addEventListener('hashchange', schedule);
  addEventListener('keydown', onKey, true);
  observer = new MutationObserver(list => { if (list.every(m => layer?.contains(m.target))) return; schedule(); });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  update();
}

export function closeHelp() {
  if (!layer) return;
  cancelAnimationFrame(raf); observer?.disconnect();
  removeEventListener('scroll', schedule, true); removeEventListener('resize', schedule);
  removeEventListener('hashchange', schedule); removeEventListener('keydown', onKey, true);
  layer.remove(); layer = null; setPressed(false);
  document.body.classList.remove('help-open');
}
function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeHelp(); } }
function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }

function update() {
  if (!layer) return;
  if (currentScreen() !== screen) return closeHelp();
  layer.querySelectorAll('.help-ring, .help-bubble, .help-leader, .help-badge').forEach(n => n.remove());

  const isSheet = screen === 'sheet';
  const seen = new Set();
  const items = TARGETS.filter(([s]) => s === screen || (!isSheet && s === 'tabs'))
    .map(([s, sel, key]) => {
      const root = s === 'sheet' ? document.getElementById('sheet') : s === 'tabs' ? document : document.getElementById('view');
      let el;
      try { el = root.querySelector(sel); } catch { return null; }
      if (!el || el.closest('[hidden]') || seen.has(el)) return null;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) return null;
      seen.add(el);
      return { r, key };
    })
    .filter(Boolean);

  const close = layer.querySelector('.help-close').getBoundingClientRect();
  const isBig = r => r.height > innerHeight * 0.4;
  const obstacles = items.filter(it => !isBig(it.r)).map(it => grow(it.r, 4));
  const placed = [grow(close, 4)];
  let ignoreObstacles = false;
  const free = (box, own) => box.left >= EDGE && box.right <= innerWidth - EDGE && box.top >= EDGE && box.bottom <= innerHeight - EDGE
    && !placed.some(p => overlaps(box, p)) && (ignoreObstacles || !obstacles.some(o => o !== own && overlaps(box, o)));
  items.sort((a, b) => (b.key === focusKey) - (a.key === focusKey) || isBig(a.r) - isBig(b.r) || a.r.top - b.r.top || a.r.left - b.r.left);

  for (const it of items) {
    const { r, key } = it;
    const own = obstacles.find(o => o.left === r.left - 4 && o.top === r.top - 4);
    ignoreObstacles = key === focusKey;
    const ring = document.createElement('div');
    ring.className = 'help-ring';
    Object.assign(ring.style, { left: `${r.left - 3}px`, top: `${r.top - 3}px`, width: `${r.width + 6}px`, height: `${r.height + 6}px` });
    layer.appendChild(ring);

    const b = document.createElement('div');
    b.className = 'help-bubble';
    b.textContent = tx(key);
    layer.appendChild(b);
    const w = b.offsetWidth, h = b.offsetHeight;
    const cx = Math.min(Math.max(r.left + r.width / 2, EDGE + 18), innerWidth - EDGE - 18);
    const cy = r.top + r.height / 2;
    const hl = Math.min(Math.max(cx - w / 2, EDGE), innerWidth - EDGE - w);
    const vt = Math.min(Math.max(cy - h / 2, EDGE), innerHeight - EDGE - h);
    const tries = [];
    if (isBig(r)) {
      for (let k = 0; k < 8; k++) tries.push({ left: hl, top: r.top + 70 + k * 40, dir: '' });
    } else {
      tries.push({ left: hl, top: r.bottom + GAP, dir: 'up' }, { left: hl, top: r.top - GAP - h, dir: 'down' });
      tries.push({ left: r.left - GAP - w, top: vt, dir: 'left' }, { left: r.right + GAP, top: vt, dir: 'right' });
      for (let k = 1; k <= 4; k++) {
        tries.push({ left: hl, top: r.bottom + GAP + k * 22, dir: 'up', leader: true });
        tries.push({ left: hl, top: r.top - GAP - h - k * 22, dir: 'down', leader: true });
      }
    }
    const lineBox = c => c.dir === 'up'
      ? { left: cx - 2, right: cx + 2, top: r.bottom + 2, bottom: c.top - 8 }
      : { left: cx - 2, right: cx + 2, top: c.top + h + 8, bottom: r.top - 2 };
    const spot = tries
      .map(c => ({ ...c, box: { left: c.left, right: c.left + w, top: c.top, bottom: c.top + h } }))
      .find(c => free(c.box, own) && (!c.leader || (!placed.some(p => overlaps(lineBox(c), p)) && !obstacles.some(o => o !== own && overlaps(lineBox(c), o)))));
    if (!spot) {
      // No room next to it: a small "?" badge opens this bubble when tapped.
      b.remove();
      const badge = document.createElement('button');
      badge.type = 'button'; badge.className = 'help-badge'; badge.textContent = '?';
      badge.setAttribute('aria-label', tx(key));
      badge.style.left = `${Math.min(Math.max(r.right - 10, EDGE), innerWidth - EDGE - 24)}px`;
      badge.style.top = `${Math.min(Math.max(r.top - 12, EDGE), innerHeight - EDGE - 24)}px`;
      badge.addEventListener('click', () => { focusKey = key; update(); });
      layer.appendChild(badge);
      continue;
    }
    placed.push(grow(spot.box, 3));
    b.style.left = `${spot.left}px`; b.style.top = `${spot.top}px`;
    if (spot.dir) b.classList.add(spot.dir);
    b.style.setProperty('--ax', `${cx - spot.left}px`);
    b.style.setProperty('--ay', `${Math.min(Math.max(cy - spot.top, 14), h - 14)}px`);
    if (spot.leader) {
      const line = document.createElement('div');
      line.className = 'help-leader';
      const y1 = spot.dir === 'up' ? r.bottom + 2 : spot.box.bottom + 8;
      const y2 = spot.dir === 'up' ? spot.top - 8 : r.top - 2;
      Object.assign(line.style, { left: `${cx - 1}px`, top: `${y1}px`, height: `${Math.max(0, y2 - y1)}px` });
      layer.insertBefore(line, b);
      placed.push({ left: cx - 3, right: cx + 3, top: y1, bottom: y2 });
    }
    if (key === focusKey) b.classList.add('focused');
  }
}

export function initHelp() {
  document.addEventListener('click', e => { if (e.target.closest('.help-btn')) { e.stopPropagation(); toggleHelp(); } }, true);
}
