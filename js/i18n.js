// Finnish / English strings. Each entry: key: [English, Finnish]
const S = {
  // tabs & subpages
  tab_today: ['Today', 'Tänään'], tab_farm: ['My farm', 'Tilani'], tab_tasks: ['Tasks', 'Tehtävät'], tab_weather: ['Weather', 'Sää'],
  tab_invoicing: ['Invoicing', 'Laskutus'], tab_geofence: ['Geofence', 'Geoaita'], tab_fleet: ['Service', 'Huolto'], tab_market: ['Prices', 'Hinnat'],
  tab_places: ['Places', 'Paikat'], tab_logbook: ['Logbook', 'Päiväkirja'],
  sub_day: ['My day', 'Päiväni'], sub_reminders: ['Reminders', 'Muistutukset'], sub_routines: ['Routines', 'Rutiinit'],
  sub_map: ['Map', 'Kartta'], sub_fields: ['Fields', 'Lohkot'], sub_tractors: ['Tractors', 'Traktorit'], sub_implements: ['Implements', 'Työkoneet'],
  sub_find: ['Find my implement', 'Etsi työkone'], sub_training: ['Training', 'Koulutus'], sub_list: ['List', 'Lista'],
  sub_now: ['Now', 'Nyt'], sub_forecast: ['Forecast', 'Ennuste'], sub_spray: ['Spraying', 'Ruiskutus'],
  sub_invoices: ['Invoices', 'Laskut'], sub_prices: ['Jobs & prices', 'Työt ja hinnat'], sub_customers: ['Customers', 'Asiakkaat'], sub_company: ['My company', 'Yritykseni'],
  sub_areas: ['Areas', 'Alueet'], sub_log: ['Event log', 'Tapahtumat'], sub_service: ['Service', 'Huolto'], sub_fuel: ['Fuel log', 'Tankkaukset'], sub_parts: ['Spare parts', 'Varaosat'],
  sub_hours: ['Work hours', 'Työtunnit'], sub_notes: ['Notes', 'Muistiinpanot'],
  fleetTab: ['Service', 'Huolto'],

  // general
  save: ['Save', 'Tallenna'], cancel: ['Cancel', 'Peruuta'], close: ['Close', 'Sulje'], delete: ['Delete', 'Poista'], edit: ['Edit', 'Muokkaa'], add: ['Add', 'Lisää'],
  yes: ['Yes', 'Kyllä'], confirm: ['Confirm', 'Vahvista'], done: ['Done', 'Valmis'], undo: ['Undo', 'Kumoa'], open: ['Open', 'Avaa'], more: ['More', 'Lisää'], all: ['All', 'Kaikki'],
  loading: ['Loading…', 'Ladataan…'], saved: ['Saved', 'Tallennettu'], deleteQ: ['Delete this item?', 'Poistetaanko tämä?'], change: ['change', 'muuta'],
  name: ['Name', 'Nimi'], title: ['Title', 'Otsikko'], date: ['Date', 'Päivämäärä'], time: ['Time', 'Aika'], dateTime: ['Date and time', 'Päivä ja aika'], notes: ['Notes', 'Lisätiedot'],
  phone: ['Phone', 'Puhelin'], email: ['Email', 'Sähköposti'], address: ['Address', 'Osoite'], location: ['Location', 'Sijainti'], days: ['days', 'pv'], left: ['left', 'jäljellä'],
  navigate: ['Navigate', 'Navigoi'], pickOnMap: ['Pick on map', 'Valitse kartalta'], useMyLocation: ['My location', 'Oma sijainti'], myLocation: ['My location', 'Oma sijainti'],
  noLocation: ['No location set', 'Sijaintia ei asetettu'], noGps: ['Location not available – check location permission', 'Sijaintia ei saatu – tarkista sijaintilupa'],
  tapMap: ['Tap the map to choose a point', 'Napauta karttaa valitaksesi pisteen'], points: ['points', 'pistettä'],
  drawHelp: ['Tap the map to add corner points. Need at least 3.', 'Napauta karttaa lisätäksesi kulmapisteitä. Vähintään 3.'],
  layerMap: ['Map', 'Kartta'], layerSat: ['Satellite', 'Satelliitti'],
  mapOffline: ['Map could not be loaded. Connect to the internet once so the app can download the map component.', 'Karttaa ei voitu ladata. Yhdistä verkkoon kerran, jotta sovellus voi ladata karttakomponentin.'],
  welcome: ['Welcome to Valtra – Your Working Day! Start by filling in your profile.', 'Tervetuloa Valtra – Your Working Day -sovellukseen! Aloita täyttämällä profiilisi.'],
  pcs: ['pcs', 'kpl'], hours: ['Hours', 'Tunnit'], start: ['Start', 'Aloita'], stop: ['Stop', 'Lopeta'], end: ['End', 'Loppu'], submit: ['Submit', 'Lähetä'],
  next: ['Next', 'Seuraava'], previous: ['Previous', 'Edellinen'], print: ['Print', 'Tulosta'], history: ['History', 'Historia'], running: ['running', 'käynnissä'],
  clearAll: ['Clear all', 'Tyhjennä'], manage: ['Manage', 'Hallitse'], category: ['Category', 'Luokka'], description: ['Description', 'Kuvaus'], qty: ['Qty', 'Määrä'],
  year: ['Year', 'Vuosi'], machine: ['Machine', 'Kone'], field: ['Field', 'Lohko'], crop: ['Crop', 'Kasvi'], areaHa: ['Area (ha)', 'Pinta-ala (ha)'],

  // notifications & profile
  notifications: ['Notifications', 'Ilmoitukset'], noNotifications: ['No notifications', 'Ei ilmoituksia'], allowNotif: ['Allow notifications', 'Salli ilmoitukset'],
  notifPermHelp: ['Allow notifications so alarms and reminders can also show when the app is in the background.', 'Salli ilmoitukset, jotta hälytykset ja muistutukset näkyvät myös sovelluksen ollessa taustalla.'],
  profile: ['Profile & settings', 'Profiili ja asetukset'], birthday: ['Birthday', 'Syntymäpäivä'], gender: ['Gender', 'Sukupuoli'], female: ['Female', 'Nainen'], male: ['Male', 'Mies'],
  other: ['Other', 'Muu'], preferNot: ['Prefer not to say', 'En halua kertoa'], homeAddress: ['Home address', 'Kotiosoite'], addressPh: ['Street, postcode, town', 'Katu, postinumero, paikkakunta'],
  addressHelp: ['Your home address is used for weather and farm news when GPS is off.', 'Kotiosoitetta käytetään sään ja uutisten hakuun, kun GPS ei ole käytössä.'],
  addressNotFound: ['Address not found on the map', 'Osoitetta ei löytynyt kartalta'], offlineAddress: ['Offline – address location will be fetched later', 'Ei verkkoyhteyttä – osoitteen sijainti haetaan myöhemmin'],
  language: ['Language', 'Kieli'], wakeTime: ['Wake-up time', 'Herätysaika'], bedTime: ['Bedtime', 'Nukkumaanmenoaika'],
  shownTabs: ['Tabs shown', 'Näytettävät välilehdet'],
  shownTabsHelp: ['Untick the features you don\'t need – their tab and functions are hidden. Your data is kept.', 'Poista rasti toiminnoista, joita et tarvitse – niiden välilehti ja toiminnot piilotetaan. Tietosi säilyvät.'],
  keepOneTab: ['Keep at least one tab selected', 'Valitse vähintään yksi välilehti'],
  dataBackup: ['Data & backup', 'Tiedot ja varmuuskopio'], dataHelp: ['All data is stored on this device only. Export a backup regularly.', 'Kaikki tiedot tallennetaan vain tähän laitteeseen. Ota varmuuskopio säännöllisesti.'],
  export: ['Export backup', 'Vie varmuuskopio'], import: ['Import backup', 'Tuo varmuuskopio'], resetAll: ['Erase all data', 'Poista kaikki tiedot'],
  resetConfirm: ['Erase ALL data from this device? This cannot be undone.', 'Poistetaanko KAIKKI tiedot tästä laitteesta? Tätä ei voi perua.'],
  imported: ['Backup imported', 'Varmuuskopio tuotu'], importFailed: ['Import failed – not a valid backup file', 'Tuonti epäonnistui – virheellinen tiedosto'],

  // today
  goodMorning: ['Good morning', 'Hyvää huomenta'], goodDay: ['Good day', 'Hyvää päivää'], goodEvening: ['Good evening', 'Hyvää iltaa'], goodNight: ['Good night', 'Hyvää yötä'],
  wake: ['Wake', 'Herätys'], bed: ['Bed', 'Nukkumaan'], setHomeHint: ['Add your home address for local weather and news.', 'Lisää kotiosoitteesi paikallista säätä ja uutisia varten.'], openProfile: ['Open profile', 'Avaa profiili'],
  runningTimers: ['Running timers', 'Käynnissä olevat ajastimet'], weatherHere: ['Weather', 'Sää'], feels: ['feels', 'tuntuu'],
  rainLast3: ['Rain, last 3 days', 'Sade, 3 vrk'], nextRain: ['Next rain', 'Seuraava sade'], noRain3d: ['No rain in 3 days', 'Ei sadetta 3 vrk:een'],
  offlineData: ['Offline – showing saved data', 'Ei yhteyttä – näytetään tallennettu tieto'], weatherFailed: ['Weather could not be loaded.', 'Säätietoja ei voitu ladata.'],
  noLocationWeather: ['Allow location or add a home address in your profile to see the weather.', 'Salli sijainti tai lisää kotiosoite profiiliin nähdäksesi sään.'],
  morningRoutine: ['Morning routine', 'Aamurutiini'], eveningRoutine: ['Evening routine', 'Iltarutiini'], todaysTasks: ["Today's tasks", 'Päivän tehtävät'],
  noTasksToday: ['No tasks for today', 'Ei tehtäviä tälle päivälle'], reminders: ['Reminders', 'Muistutukset'], serviceAttention: ['Service needed', 'Huolto tarpeen'],
  overdue: ['Overdue', 'Myöhässä'], dueSoon: ['Due soon', 'Pian'], geofencesActive: ['Active geofences', 'Aktiiviset geoaidat'],
  farmNews: ['Farming news', 'Maatalousuutiset'], noNews: ['No news found', 'Uutisia ei löytynyt'], newsFailed: ['News could not be loaded right now.', 'Uutisia ei voitu ladata juuri nyt.'],
  daySummary: ['Day summary', 'Päivän yhteenveto'], tasksDone: ['Tasks done', 'Tehty'], hoursWorked: ['Worked', 'Työaika'], unbilled: ['Unbilled', 'Laskuttamatta'],
  createInvoices: ['Create invoices', 'Tee laskut'], bedtimeIn: ['Bedtime in', 'Nukkumaanmenoon'], restWell: ['Rest well – tomorrow is another working day.', 'Lepää hyvin – huomenna on uusi työpäivä.'],
  remindersHelp: ['Reminders pop up as an alarm while the app is open.', 'Muistutukset näkyvät hälytyksenä, kun sovellus on auki.'],
  noReminders: ['No reminders', 'Ei muistutuksia'], newReminder: ['New reminder', 'Uusi muistutus'], editReminder: ['Edit reminder', 'Muokkaa muistutusta'], reminder: ['Reminder', 'Muistutus'],
  repeat: ['Repeat', 'Toisto'], rep_none: ['No repeat', 'Ei toistoa'], rep_daily: ['Daily', 'Päivittäin'], rep_weekly: ['Weekly', 'Viikoittain'], rep_monthly: ['Monthly', 'Kuukausittain'],
  routinesHelp: ['Checklists shown on the Today page in the morning and in the evening. Use ▲ ▼ to change the order.', 'Tarkistuslistat näkyvät Tänään-sivulla aamulla ja illalla. Muuta järjestystä ▲ ▼ -painikkeilla.'], addStep: ['Add a step…', 'Lisää kohta…'],

  // tasks
  newTask: ['New task', 'Uusi tehtävä'], editTask: ['Edit task', 'Muokkaa tehtävää'], untitled: ['Untitled', 'Nimetön'], markDone: ['Done', 'Tehty'],
  noTasks: ['No tasks', 'Ei tehtäviä'], filter_open: ['Open', 'Avoimet'], filter_today: ['Today', 'Tänään'], filter_done: ['Done', 'Tehdyt'], filter_uninvoiced: ['To invoice', 'Laskutettavat'], filter_all: ['All', 'Kaikki'],
  taskAtPoint: ['Task here', 'Tehtävä tähän'], taskTitle: ['Task', 'Tehtävä'], taskTitlePh: ['e.g. Baling, Field 3', 'esim. Paalaus, lohko 3'],
  invoicingSection: ['Invoicing', 'Laskutus'], customer: ['Customer', 'Asiakas'], jobToInvoice: ['Job to invoice', 'Laskutettava työ'],
  noCustomersHint: ['Add customers under Invoicing › Customers.', 'Lisää asiakkaat kohdassa Laskutus › Asiakkaat.'],
  fieldArea: ['field', 'lohko'], hoursManual: ['Hours (manual)', 'Tunnit (käsin)'], timer: ['Timer', 'Ajastin'], timerTotal: ['Timer total', 'Ajastimen kertymä'],
  quantity: ['Quantity', 'Määrä'], materialsProduced: ['Materials produced / used', 'Tuotetut / käytetyt materiaalit'], addMaterial: ['Add material', 'Lisää materiaali'], count: ['count', 'määrä'],
  totalExVat: ['Total (ex VAT)', 'Yhteensä (alv 0)'], invoiced: ['Invoiced', 'Laskutettu'], sendInvoice: ['Send invoice', 'Lähetä lasku'], resendInvoice: ['Resend invoice', 'Lähetä lasku uudelleen'],
  deleteTaskQ: ['Delete this task?', 'Poistetaanko tehtävä?'], pickCustomerFirst: ['Choose a customer first', 'Valitse ensin asiakas'],
  nothingToInvoice: ['Choose a job or materials to invoice', 'Valitse laskutettava työ tai materiaali'], customerNoEmail: ['Customer has no email address', 'Asiakkaalla ei ole sähköpostiosoitetta'],
  timerStarted: ['Timer started', 'Ajastin käynnistetty'], timerStopped: ['Timer stopped', 'Ajastin pysäytetty'],

  // farm
  drawField: ['Draw field', 'Piirrä lohko'], setImplementLoc: ['Set machine location', 'Aseta koneen sijainti'], addMachineFirst: ['Add a tractor or implement first', 'Lisää ensin traktori tai työkone'],
  locationSet: ['location saved', 'sijainti tallennettu'], locationSaved: ['Location saved', 'Sijainti tallennettu'], notDrawn: ['not drawn on map', 'ei piirretty kartalle'],
  noFields: ['No fields yet. Add one or draw it on the map.', 'Ei lohkoja. Lisää lohko tai piirrä se kartalle.'], newField: ['New field', 'Uusi lohko'], editField: ['Edit field', 'Muokkaa lohkoa'],
  fieldCode: ['Field ID', 'Lohkotunnus'], fieldCodePh: ['e.g. 123-45678-9', 'esim. 123-45678-9'], drawnArea: ['Area from map', 'Pinta-ala kartalta'], redraw: ['Redraw', 'Piirrä uudelleen'], drawOnMap: ['Draw on map', 'Piirrä kartalle'],
  noTractors: ['No tractors yet', 'Ei traktoreita'], noImplements: ['No implements yet', 'Ei työkoneita'], newTractor: ['New tractor', 'Uusi traktori'], newImplement: ['New implement', 'Uusi työkone'],
  implementPh: ['e.g. Round baler', 'esim. Pyöröpaalain'], make: ['Make', 'Merkki'], model: ['Model', 'Malli'], regNumber: ['Registration no.', 'Rekisterinumero'], serial: ['Serial no.', 'Sarjanumero'],
  engineHours: ['Engine hours', 'Käyttötunnit'], workingWidth: ['Working width (m)', 'Työleveys (m)'], serviceReminders: ['Service reminders', 'Huoltomuistutukset'], spareParts: ['Spare parts', 'Varaosat'],
  noLocatedMachines: ['No machine has a saved location yet. Mark where you left your implement on the map.', 'Yhdellekään koneelle ei ole tallennettu sijaintia. Merkitse kartalle, mihin jätit työkoneen.'],
  waitingGps: ['Waiting for GPS…', 'Odotetaan GPS:ää…'], navigateMaps: ['Navigate', 'Navigoi'], showOnMap: ['Show on map', 'Näytä kartalla'], bearing: ['Direction', 'Suunta'],
  enableCompass: ['Enable compass', 'Ota kompassi käyttöön'], northUp: ['arrow points relative to north', 'nuoli suhteessa pohjoiseen'],
  findHelp: ['The arrow uses your phone compass when available. "Navigate" opens turn-by-turn directions in Google Maps.', 'Nuoli käyttää puhelimen kompassia, jos se on saatavilla. "Navigoi" avaa reittiohjeet Google Mapsissa.'],
  trainingHelp: ['Short courses on smart features. Pass the quiz to earn a certificate. (Sample content – to be replaced with official Valtra training material.)', 'Lyhyitä kursseja älytoiminnoista. Läpäise visa ja saat todistuksen. (Esimerkkisisältö – korvataan virallisella Valtran koulutusmateriaalilla.)'],
  lessons: ['lessons', 'oppituntia'], lesson: ['Lesson', 'Oppitunti'], myCertificates: ['My certificates', 'Todistukseni'], noCertificates: ['No certificates yet', 'Ei vielä todistuksia'],
  startQuiz: ['Start quiz', 'Aloita visa'], quiz: ['Quiz', 'Visa'], score: ['Score', 'Pisteet'], quizRetry: ['All answers must be correct to get the certificate.', 'Kaikkien vastausten on oltava oikein todistuksen saamiseksi.'],
  reviewLessons: ['Review lessons', 'Kertaa oppitunnit'], tryAgain: ['Try again', 'Yritä uudelleen'], certificate: ['Certificate', 'Todistus'], certEarned: ['Certificate earned', 'Todistus ansaittu'],
  certifies: ['This certifies that', 'Täten todistetaan, että'], hasCompleted: ['has successfully completed the course', 'on suorittanut hyväksytysti kurssin'],

  // weather
  tapMapWeather: ['Tap the map to see weather for any location', 'Napauta karttaa nähdäksesi sään missä tahansa'], selectLocation: ['Tap the map to choose a location', 'Valitse sijainti napauttamalla karttaa'],
  gusts: ['gusts', 'puuskat'], humidity: ['humidity', 'kosteus'], firstHour: ['First hour', 'Ensimmäinen tunti'], spellTotal: ['rain spell total', 'sadejakso yhteensä'], probability: ['probability', 'todennäköisyys'],
  sevenDays: ['7 days', '7 päivää'], next24h: ['Next 24 hours', 'Seuraavat 24 tuntia'], sprayWindow: ['Spraying conditions', 'Ruiskutusolosuhteet'],
  sprayHelp: ['Good = wind 0.5–4 m/s, 5–25 °C and no rain in the next 3 hours.', 'Hyvä = tuuli 0,5–4 m/s, 5–25 °C eikä sadetta seuraavaan 3 tuntiin.'],
  sprayGood: ['Good', 'Hyvä'], sprayOk: ['Fair', 'Kohtalainen'], sprayBad: ['Poor', 'Huono'], nextGood: ['Next good window', 'Seuraava hyvä ikkuna'], noGoodWindow: ['No good window in the next 48 h', 'Ei hyvää ikkunaa 48 h sisällä'],
  sprayDisclaimer: ['Indicative only. Always follow the product label and local regulations.', 'Suuntaa-antava. Noudata aina valmisteen käyttöohjetta ja määräyksiä.'],
  wx_clear: ['Clear', 'Selkeää'], wx_mainlyClear: ['Mainly clear', 'Enimmäkseen selkeää'], wx_partlyCloudy: ['Partly cloudy', 'Puolipilvistä'], wx_overcast: ['Overcast', 'Pilvistä'],
  wx_fog: ['Fog', 'Sumua'], wx_drizzle: ['Drizzle', 'Tihkua'], wx_freezingDrizzle: ['Freezing drizzle', 'Jäätävää tihkua'], wx_rain: ['Rain', 'Sadetta'], wx_heavyRain: ['Heavy rain', 'Rankkasadetta'],
  wx_freezingRain: ['Freezing rain', 'Jäätävää sadetta'], wx_snow: ['Snow', 'Lumisadetta'], wx_heavySnow: ['Heavy snow', 'Runsasta lumisadetta'], wx_showers: ['Showers', 'Sadekuuroja'],
  wx_snowShowers: ['Snow showers', 'Lumikuuroja'], wx_thunder: ['Thunderstorm', 'Ukkosta'], wx_unknown: ['–', '–'],

  // invoicing
  invoice: ['Invoice', 'Lasku'], invoices: ['Invoices', 'Laskut'], invoiceDate: ['Invoice date', 'Laskun päivämäärä'], dueDate: ['Due date', 'Eräpäivä'], due: ['due', 'erä'],
  billTo: ['Bill to', 'Laskutetaan'], businessId: ['Business ID', 'Y-tunnus'], net: ['Net', 'Veroton'], vat: ['VAT', 'ALV'], total: ['Total', 'Yhteensä'], payTo: ['Pay to', 'Maksun saaja'],
  reference: ['Reference', 'Viitenumero'], unitPrice: ['Unit price', 'á-hinta'], exVat: ['ex VAT', 'alv 0'],
  companySetupHint: ['Fill in your company name and IBAN so they appear on invoices.', 'Täytä yrityksesi nimi ja IBAN, jotta ne näkyvät laskuissa.'],
  readyToInvoice: ['Ready to invoice', 'Laskutusvalmiit'], openInvoices: ['Open', 'Avoimet'], tasksLower: ['tasks', 'tehtävää'], createInvoice: ['Create invoice', 'Luo lasku'],
  nothingReady: ['No completed, uninvoiced tasks with a customer and price.', 'Ei valmiita laskuttamattomia tehtäviä, joilla on asiakas ja hinta.'],
  tasksWithoutCustomer: ['completed task(s) have no customer selected', 'valmiilla tehtävällä ei ole asiakasta'],
  noInvoices: ['No invoices yet', 'Ei laskuja'], paid: ['Paid', 'Maksettu'], sendEmail: ['Send by email', 'Lähetä sähköpostilla'], copyText: ['Copy text', 'Kopioi teksti'],
  printPdf: ['Print / PDF', 'Tulosta / PDF'], markPaid: ['Mark paid', 'Merkitse maksetuksi'], markUnpaid: ['Mark unpaid', 'Merkitse avoimeksi'], copied: ['Copied', 'Kopioitu'], copyFailed: ['Copy failed', 'Kopiointi epäonnistui'],
  deleteInvoiceQ: ['Delete this invoice? Its tasks become uninvoiced again.', 'Poistetaanko lasku? Sen tehtävät palautuvat laskuttamattomiksi.'],
  pricesHelp: ['Define the jobs and materials you invoice. They can then be selected on each task card.', 'Määritä laskutettavat työt ja materiaalit. Ne voi valita jokaisella tehtäväkortilla.'],
  jobsToInvoice: ['Jobs to invoice', 'Laskutettavat työt'], materials: ['Materials', 'Materiaalit'], noJobs: ['No jobs', 'Ei töitä'], noMaterials: ['No materials', 'Ei materiaaleja'],
  pricesExVat: ['All prices are without VAT; VAT is added on the invoice.', 'Kaikki hinnat ilman arvonlisäveroa; ALV lisätään laskulle.'],
  mode_unit: ['Per unit', 'Kappaleittain'], mode_area: ['By area', 'Pinta-alan mukaan'], mode_time: ['By time', 'Ajan mukaan'],
  newJob: ['New job', 'Uusi työ'], editJob: ['Edit job', 'Muokkaa työtä'], jobName: ['Job name', 'Työn nimi'], jobNamePh: ['e.g. Baling', 'esim. Paalaus'],
  invoicingBy: ['Invoice by', 'Laskutusperuste'], unitName: ['Unit', 'Yksikkö'], price: ['Price', 'Hinta'],
  newMaterial: ['New material', 'Uusi materiaali'], editMaterial: ['Edit material', 'Muokkaa materiaalia'], materialName: ['Material name', 'Materiaalin nimi'], materialPh: ['e.g. Round bale', 'esim. Pyöröpaali'],
  noCustomers: ['No customers yet', 'Ei asiakkaita'], newCustomer: ['New customer', 'Uusi asiakas'], customerName: ['Customer name', 'Asiakkaan nimi'], contactPerson: ['Contact person', 'Yhteyshenkilö'],
  invoicingDetails: ['Invoicing details', 'Laskutustiedot'], paymentTerm: ['Payment term (days)', 'Maksuehto (pv)'], eInvoiceAddress: ['E-invoice address', 'Verkkolaskuosoite'], eInvoiceOperator: ['E-invoice operator', 'Välittäjätunnus'],
  companyHelp: ['These details are printed on your invoices.', 'Nämä tiedot tulostuvat laskuillesi.'], companyName: ['Company name', 'Yrityksen nimi'], vatPct: ['VAT %', 'ALV %'], nextInvoiceNo: ['Next invoice no.', 'Seuraava laskunro'],

  // geofence
  geoEntered: ['Entered area', 'Saavuttiin alueelle'], geoExited: ['Left area', 'Poistuttiin alueelta'], geofenceAlarm: ['Geofence alarm', 'Geoaitahälytys'], dismiss: ['OK', 'Kuittaa'],
  onEnter: ['entering', 'saapuessa'], onExit: ['exiting', 'poistuessa'], noAlarm: ['no alarm', 'ei hälytystä'], monitoring: ['Monitoring location', 'Sijaintia seurataan'], notMonitoring: ['Not monitoring', 'Ei seurantaa'],
  activeAreas: ['active areas', 'aktiivista aluetta'],
  geofenceNote: ['Alarms work while the app is open (also with the screen dimmed on most phones). Keep the app open during work.', 'Hälytykset toimivat, kun sovellus on auki (useimmissa puhelimissa myös näytön himmentyessä). Pidä sovellus auki työn aikana.'],
  addCircle: ['Circle area', 'Ympyräalue'], drawArea: ['Draw area', 'Piirrä alue'], newGeofence: ['New geofence', 'Uusi geoaita'], geofencePh: ['e.g. Home yard', 'esim. Kotipiha'],
  radiusM: ['Radius (m)', 'Säde (m)'], areaSize: ['Area', 'Pinta-ala'], alarmWhen: ['Alarm pop-up when', 'Hälytys, kun'], alarmEnter: ['Entering the area', 'Saavutaan alueelle'], alarmExit: ['Exiting the area', 'Poistutaan alueelta'],
  active: ['Active', 'Käytössä'], youAreInside: ['You are inside this area', 'Olet alueen sisällä'], youAreOutside: ['You are outside this area', 'Olet alueen ulkopuolella'], testAlarm: ['Test', 'Testaa'],
  pickAlarmType: ['Choose entering, exiting or both', 'Valitse saapuminen, poistuminen tai molemmat'], noGeofences: ['No geofences yet', 'Ei geoaitoja'], addOnMap: ['Add on map', 'Lisää kartalla'], noEvents: ['No events', 'Ei tapahtumia'],

  // fleet
  every: ['every', 'välein'], markServiced: ['Serviced', 'Huollettu'], noServices: ['No service reminders yet. Tap + to add one.', 'Ei huoltomuistutuksia. Lisää painamalla +.'],
  serviceNote: ['Keep engine hours up to date for accurate reminders.', 'Pidä käyttötunnit ajan tasalla, jotta muistutukset ovat tarkkoja.'], serviceLogged: ['Service logged', 'Huolto kirjattu'],
  newService: ['New service reminder', 'Uusi huoltomuistutus'], editService: ['Edit service reminder', 'Muokkaa huoltomuistutusta'], serviceItem: ['Service item', 'Huoltokohde'],
  serviceSuggestions: ['Engine oil & filter|Fuel filters|Air filter|Hydraulic oil & filter|Transmission oil|Cabin air filter|Greasing|AdBlue filter|Annual inspection', 'Moottoriöljy ja suodatin|Polttoainesuodattimet|Ilmansuodatin|Hydrauliöljy ja suodatin|Vaihteistoöljy|Ohjaamon raitisilmasuodatin|Rasvaus|AdBlue-suodatin|Katsastus / vuosihuolto'],
  intervalHours: ['Interval (h)', 'Väli (h)'], intervalDays: ['Interval (days)', 'Väli (pv)'], lastDoneHours: ['Last done at (h)', 'Viimeksi (h)'], lastDoneDate: ['Last done on', 'Viimeksi (pvm)'],
  checkManual: ['Check the correct intervals from the operator\'s manual.', 'Tarkista oikeat huoltovälit käyttöohjekirjasta.'], needInterval: ['Set an hour or day interval', 'Aseta tunti- tai päiväväli'],
  serviceDue: ['Service due', 'Huolto erääntynyt'], serviceSoon: ['Service soon', 'Huolto pian'],
  cost: ['Cost', 'Kustannus'], fillUps: ['Fill-ups', 'Tankkaukset'], avgConsumption: ['Average consumption', 'Keskikulutus'], noFuel: ['No fuel entries', 'Ei tankkauksia'],
  addFuel: ['Add fill-up', 'Lisää tankkaus'], editFuel: ['Edit fill-up', 'Muokkaa tankkausta'], liters: ['Litres', 'Litrat'], pricePerL: ['Price €/l', 'Hinta €/l'],
  webshop: ['Parts webshop', 'Varaosaverkkokauppa'], webshopHelp: ['Order genuine parts for your fleet. Serial numbers are listed below for quick lookup.', 'Tilaa alkuperäisiä osia kalustollesi. Sarjanumerot löytyvät alta nopeaa hakua varten.'],
  openWebshop: ['Open webshop', 'Avaa verkkokauppa'], webshopUrl: ['Webshop address', 'Verkkokaupan osoite'], partsList: ['Parts list', 'Osalista'], noParts: ['No parts on the list', 'Ei osia listalla'],
  sendToDealer: ['Send to dealer', 'Lähetä jälleenmyyjälle'], dealerEmail: ['Dealer email', 'Jälleenmyyjän sähköposti'], fleetInfo: ['My fleet', 'Kalustoni'],
  addPart: ['Add part', 'Lisää osa'], editPart: ['Edit part', 'Muokkaa osaa'], partNumber: ['Part number', 'Osanumero'], partPh: ['e.g. Oil filter', 'esim. Öljynsuodatin'],
  partNeedInfo: ['Enter a part number or description', 'Anna osanumero tai kuvaus'],
  partsMailSubject: ['Spare parts order request', 'Varaosatilaus'], partsMailIntro: ['Hello,\n\nI would like to order the following parts:', 'Hei,\n\nhaluaisin tilata seuraavat osat:'],

  // market
  marketHelp: ['Your own price list: add a price whenever you get an offer from your buyer (e.g. barley, rapeseed, milk). Each entry builds the trend line.', 'Oma hintaseurantasi: lisää hinta aina, kun saat tarjouksen ostajalta (esim. ohra, rypsi, maito). Jokainen merkintä kasvattaa trendiviivaa.'],
  sub_markets: ['Markets', 'Markkinat'], sub_myprices: ['My prices', 'Omat hinnat'], todayLabel: ['Today', 'Tänään'],
  connectMarket: ['Connect daily market prices', 'Yhdistä päivittäiset markkinahinnat'],
  marketKeyHelp: ['Daily prices come from API Ninjas. Create a free account there, copy your API key and paste it here. The free plan gives the latest daily settlement price and is for personal, non-commercial use.', 'Päivittäiset hinnat haetaan API Ninjas -palvelusta. Luo sinne ilmainen tili, kopioi API-avain ja liitä se tähän. Ilmainen taso antaa viimeisimmän päivän päätöshinnan ja on tarkoitettu henkilökohtaiseen, ei-kaupalliseen käyttöön.'],
  marketServerHelp: ['Market prices come from the Valtra price server (a Cloudflare Worker). It fetches prices once a day and keeps the history, so the trend line is complete even on days you do not open the app.', 'Markkinahinnat tulevat Valtran hintapalvelimelta (Cloudflare Worker). Se hakee hinnat kerran päivässä ja säilyttää historian, joten trendiviiva on täydellinen, vaikka et avaisi sovellusta joka päivä.'],
  marketServerUrl: ['Price server address', 'Hintapalvelimen osoite'], ownApiKey: ['Or: your own API Ninjas key (without a server)', 'Tai: oma API Ninjas -avain (ilman palvelinta)'],
  enterApiKey: ['Enter API key', 'Syötä API-avain'], getFreeKey: ['Get a free API key', 'Hae ilmainen API-avain'], apiKeySettings: ['Market data settings', 'Markkinadatan asetukset'],
  refresh: ['Refresh', 'Päivitä'], updated: ['Updated', 'Päivitetty'], badKey: ['The API key was not accepted. Check it and try again.', 'API-avainta ei hyväksytty. Tarkista avain ja yritä uudelleen.'],
  marketFailed: ['Market prices could not be loaded right now.', 'Markkinahintoja ei voitu ladata juuri nyt.'], noDataNow: ['No data right now', 'Ei tietoa juuri nyt'],
  wk: ['wk', 'vk'], dataPoints: ['days recorded', 'päivää tallennettu'], lastSettlement: ['Settlement price', 'Päätöshinta'], contract: ['contract', 'sopimus'],
  marketDisclaimer: ['Reference prices from US futures exchanges (CBOT/NYMEX), converted to euros with ECB exchange rates. They show the market direction – local farm-gate prices in Finland differ. The 12-month curve uses daily closing prices of the front-month contract (Yahoo Finance) and grows every day.', 'Viitehinnat Yhdysvaltain futuuripörsseistä (CBOT/NYMEX) euroiksi muunnettuna EKP:n kursseilla. Ne kertovat markkinan suunnan – tilahinnat Suomessa poikkeavat. 12 kuukauden käyrä perustuu lähimmän futuurin päivittäisiin päätöskursseihin (Yahoo Finance) ja pitenee päivittäin.'],
  dataBy: ['Prices', 'Hinnat'], fxBy: ['FX: ECB via Frankfurter', 'Valuutta: EKP / Frankfurter'],
  range_1m: ['1 M', '1 kk'], range_3m: ['3 M', '3 kk'], range_1y: ['1 Y', '1 v'], range_all: ['All', 'Kaikki'],
  last12m: ['Last 12 months', 'Viimeiset 12 kk'], vs12mAgo: ['vs. year ago', 'vs. vuosi sitten'],
  noDataRange: ['No prices in this period', 'Ei hintoja tällä aikavälillä'],
  trendBuilds: ['The 12-month history is still loading – check again in a moment.', '12 kuukauden historia latautuu vielä – tarkista hetken kuluttua.'],
  previousClose: ['Previous close', 'Edellinen päätös'], change24h: ['Change', 'Muutos'], dayRange: ['Day range', 'Päivän vaihteluväli'], range52w: ['52-week range', '52 viikon vaihteluväli'],
  originalQuote: ['Original quote', 'Alkuperäinen noteeraus'], marketsToday: ['Market prices', 'Markkinahinnat'],
  noPriceYet: ['No price yet – tap to add', 'Ei hintaa – lisää napauttamalla'], addCommodity: ['Add commodity', 'Lisää tuote'], priceSources: ['Market price sources', 'Markkinahintojen lähteet'],
  noteSource: ['Note / source', 'Huomio / lähde'], notePh: ['e.g. buyer offer', 'esim. ostajan tarjous'], addPrice: ['Add price', 'Lisää hinta'],

  // places
  addPlace: ['Add place', 'Lisää paikka'], noPlaces: ['No saved places', 'Ei tallennettuja paikkoja'], saveCurrent: ['Save current spot', 'Tallenna nykyinen'],
  cat_home: ['Home', 'Koti'], cat_field: ['Field', 'Pelto'], cat_dryer: ['Grain dryer', 'Kuivuri'], cat_storage: ['Storage', 'Varasto'], cat_fuel: ['Fuel', 'Polttoaine'], cat_dealer: ['Dealer / workshop', 'Jälleenmyyjä / korjaamo'],
  cat_buyer: ['Buyer / customer', 'Ostaja / asiakas'], cat_water: ['Water point', 'Vesipiste'], cat_gate: ['Gate / access', 'Portti / kulku'], cat_other: ['Other', 'Muu'],

  // logbook
  clockIn: ['Clock in', 'Aloita työpäivä'], clockOut: ['Clock out', 'Lopeta työpäivä'], clockedIn: ['Clocked in', 'Työpäivä aloitettu'], clockedInAt: ['Clocked in at', 'Aloitettu klo'],
  clockHelp: ['Track your working time with one tap.', 'Seuraa työaikaasi yhdellä napautuksella.'], thisWeek: ['This week', 'Tällä viikolla'], thisMonth: ['This month', 'Tässä kuussa'],
  noHours: ['No hours logged', 'Ei kirjattuja tunteja'], addManually: ['Add manually', 'Lisää käsin'], addHours: ['Add hours', 'Lisää tunnit'], editEntry: ['Edit entry', 'Muokkaa merkintää'],
  activity: ['Activity', 'Työ'], activityPh: ['e.g. Feeding, repairs', 'esim. Ruokinta, korjaukset'], work: ['Work', 'Työ'], enterHours: ['Enter hours or start and end time', 'Anna tunnit tai alku- ja loppuaika'],
  sprayLogHelp: ['Keep a record of plant protection product use. Export as CSV for your records.', 'Pidä kirjaa kasvinsuojeluaineiden käytöstä. Vie CSV-tiedostona arkistoon.'],
  noSprays: ['No spray records', 'Ei ruiskutusmerkintöjä'], addRecord: ['Add record', 'Lisää merkintä'], product: ['Product', 'Valmiste'], dose: ['Dose', 'Annos'], target: ['Target', 'Kohde'],
  windMs: ['Wind (m/s)', 'Tuuli (m/s)'], operator: ['Operator', 'Käyttäjä'], notePlaceholder: ['Write a note…', 'Kirjoita muistiinpano…'],
};

const KEY = 'valtra-app-v1';
let current = 'fi';
try { current = JSON.parse(localStorage.getItem(KEY) || '{}')?.profile?.lang || ((navigator.language || '').toLowerCase().startsWith('fi') ? 'fi' : 'en'); } catch {}

export const lang = () => current;
export function setLang(l) {
  current = l === 'en' ? 'en' : 'fi';
  import('./store.js').then(({ store }) => { store.d.profile.lang = current; store.save(); });
}
export function t(key) {
  const e = S[key];
  if (!e) { console.warn('missing i18n key', key); return key; }
  return e[current === 'fi' ? 1 : 0];
}
