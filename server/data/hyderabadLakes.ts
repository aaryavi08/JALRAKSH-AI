import type { LakeRecord } from '../../src/types/jalraksh';

/**
 * Authoritative baseline registry of 16 lakes across the Hyderabad Metropolitan Region.
 * Coordinates and bounding boxes are WGS84.
 * Official FTL shapefiles are not bundled locally unless imported; OpenStreetMap Overpass
 * waterbody polygons are queried live by the backend and labeled explicitly as OSM GIS boundaries.
 */
export const HYDERABAD_LAKES: LakeRecord[] = [
  {
    id: 'hussain-sagar',
    name: 'Hussain Sagar',
    alternateNames: ['Tank Bund Lake'],
    location: 'Central Hyderabad (between Hyderabad & Secunderabad)',
    mandalDistrict: 'Khairatabad / Secunderabad, Hyderabad District',
    basinZone: 'Hussain Sagar Sub-Basin',
    coordinates: { lat: 17.4239, lng: 78.4738 },
    bbox: [78.456, 17.406, 78.492, 17.440],
    documentedSurfaceAreaHa: 570,
    documentedAreaSource: 'HMDA Lake Protection Committee / JICA Hussain Sagar Conservation Project (historical ~5.7 sq km)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: 513.43,
      officialFtlShapefileLoaded: false,
      notes: 'HMDA lake ID 2400-series notified FTL benchmark recorded at +513.43 m MSL; official cadastral shapefile import supported via GIS upload.'
    },
    historicalBackground:
      'Constructed in 1562 CE by Hazrat Hussain Shah Wali during the reign of Ibrahim Quli Qutb Shah on a tributary of the Musi River.',
    originAndSignificance:
      'Built as an irrigation and drinking water reservoir connecting the twin cities of Hyderabad and Secunderabad; today a central urban hydrological and cultural landmark.',
    geographicalDetails:
      'Fed historically by four major nalas (Balkapur, Banjara, Kukatpally, and Picket nalas) with surplus discharge flowing toward the Musi River.',
    environmentalStatus: {
      waterSpreadNotes: 'Satellite monitoring tracks seasonal aquatic macrophyte (water hyacinth) cover versus open water surface.',
      historicalTrends: 'Substantial historical shoreline reduction documented since mid-20th century urban expansion; stabilized around Tank Bund and Necklace Road embankments.',
      vegetationCondition: 'Dense floating macrophyte growth periodically occurs near northern and western nala inlets.',
      surroundingDevelopment: 'Completely encircled by high-density commercial, institutional, and transport corridors (Necklace Road, Tank Bund, Sanjeevaiah Park).',
      knownPollutionIssues: 'Documented untreated domestic sewage and industrial effluent inflows via Kukatpally and Banjara nalas; monitored by TSPCB.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Urban Lake · JICA Conservation Project',
      initiatives: [
        'Hussain Sagar Lake and Catchment Area Improvement Project (HCIP) supported by JICA',
        'Interception and diversion (I&D) of major nalas with Sewage Treatment Plants (STPs) at Amberpet, Khairatabad, and Necklace Road',
        'HMDA lake shoreline dredging and floating trash skimming operations'
      ],
      concerns: [
        'Nutrient loading and algal blooms from storm-water/sewage overflow during monsoon',
        'Heavy metal accumulation in lake-bed sediments noted in TSPCB/CPCB assessments',
        'Immersion residue and stormwater runoff from dense urban catchment'
      ],
      restorationActivities: [
        'Multiple STPs commissioned along catchment nalas to divert dry-weather sewage flow',
        'Periodic mechanical harvesting of water hyacinth by GHMC/HMDA'
      ]
    },
    officialReferences: [
      {
        title: 'HMDA Lake Protection Committee & Lakes Registry',
        institution: 'Hyderabad Metropolitan Development Authority (HMDA)',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Official metropolitan lake notification and FTL/buffer demarcation authority.'
      },
      {
        title: 'Water Quality Monitoring of Lakes in Hyderabad',
        institution: 'Telangana Pollution Control Board (TGPCB / TSPCB)',
        year: '2024',
        type: 'Regulatory / Legal',
        url: 'https://tspcb.cgg.gov.in/',
        notes: 'Monthly/seasonal physico-chemical water quality monitoring reports.'
      },
      {
        title: 'National Lake Conservation Plan & Urban Lakes Guidelines',
        institution: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
        year: '2023',
        type: 'Government Record',
        url: 'https://moef.gov.in/',
        notes: 'Central funding and wetland conservation framework.'
      }
    ]
  },
  {
    id: 'durgam-cheruvu',
    name: 'Durgam Cheruvu',
    alternateNames: ['Secret Lake'],
    location: 'Jubilee Hills / Madhapur, West Hyderabad',
    mandalDistrict: 'Serilingampally Mandal, Rangareddy District',
    basinZone: 'West / IT Corridor',
    coordinates: { lat: 17.4301, lng: 78.3897 },
    bbox: [78.379, 17.420, 78.400, 17.439],
    documentedSurfaceAreaHa: 65,
    documentedAreaSource: 'HMDA / Telangana Tourism & Serilingampally Revenue Records (~65–83 ha historical extent)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified by HMDA Lake Protection Committee; subject to Telangana High Court & HYDRAA buffer-zone enforcement reviews.'
    },
    historicalBackground:
      'Constructed during the Qutb Shahi era between 16th and 17th centuries, tucked amidst granite boulders near Golconda Fort.',
    originAndSignificance:
      'Historically served as a concealed drinking-water source for the residents of Golconda Fort, earning the moniker "Secret Lake".',
    geographicalDetails:
      'Surrounded by Deccan granite rock formations on the eastern side and rapid IT/commercial corridors (HITEC City / Madhapur) on the western and northern sides.',
    environmentalStatus: {
      waterSpreadNotes: 'Clear boundary contrast against granite outcrops makes shoreline vegetation and built-up encroachment visually distinct in Sentinel-2 imagery.',
      historicalTrends: 'Significant urban densification around the immediate catchment since 2005 with HITEC City development.',
      vegetationCondition: 'Fringing rock-scrub and marshy vegetation along northern inlet; periodic hyacinth management.',
      surroundingDevelopment: 'High-rise residential towers, cable-stayed bridge (opened 2020), and IT campuses adjacent to buffer zone.',
      knownPollutionIssues: 'Stormwater and residential sewage seepage from Madhapur/Kavuri Hills catchment; STP augmentation undertaken.'
    },
    conservationInfo: {
      designation: 'HMDA Protected Lake · Ecotourism & Bio-Park',
      initiatives: [
        'Installation of dedicated STP for Madhapur catchment inflows',
        'Fencing and walkway perimeter demarcation by HMDA / GHMC',
        'Deccan rock heritage conservation around eastern granite formations'
      ],
      concerns: [
        'Construction pressure within 30 m buffer zone and FTL disputes in high-value real estate corridor',
        'Increased impervious runoff from surrounding paved IT zones'
      ],
      restorationActivities: [
        'Aeration fountains and floating islands piloted for dissolved oxygen improvement',
        'Sewage diversion works along Kavuri Hills inlet'
      ]
    },
    officialReferences: [
      {
        title: 'HMDA Lakes Protection & FTL Demarcation Portal',
        institution: 'Hyderabad Metropolitan Development Authority (HMDA)',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Primary municipal lake registry and FTL notification authority.'
      },
      {
        title: 'TSPCB Water Bodies Monitoring Data',
        institution: 'Telangana Pollution Control Board',
        year: '2024',
        type: 'Regulatory / Legal',
        url: 'https://tspcb.cgg.gov.in/',
        notes: 'Ambient surface water quality monitoring records.'
      }
    ]
  },
  {
    id: 'osman-sagar',
    name: 'Osman Sagar',
    alternateNames: ['Gandipet Lake'],
    location: 'Gandipet, Western Hyderabad',
    mandalDistrict: 'Gandipet Mandal, Rangareddy District',
    basinZone: 'Upper Musi / Osmansagar',
    coordinates: { lat: 17.3761, lng: 78.2995 },
    bbox: [78.250, 17.345, 78.340, 17.405],
    documentedSurfaceAreaHa: 4600,
    documentedAreaSource: 'HMWSSB / Irrigation & CAD Department Telangana (~46 sq km at FTL)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: 545.6,
      officialFtlShapefileLoaded: false,
      notes: 'Protected under G.O.Ms.No. 111 (1996) catchment protection framework and subsequent state regulatory orders; FTL 1,790 ft (~545.6 m).'
    },
    historicalBackground:
      'Constructed in 1920 across the Musi River (Esi/Musi confluence) by Mir Osman Ali Khan, the VII Nizam of Hyderabad, following the devastating 1908 Great Musi Flood, engineered by Sir M. Visvesvaraya.',
    originAndSignificance:
      'Critical flood-control and drinking-water reservoir supplying Hyderabad via HMWSSB for over a century.',
    geographicalDetails:
      'Large dendritic reservoir spanning Gandipet and Shankarpally catchment zones; sensitive to upper catchment monsoon inflows and land-use changes.',
    environmentalStatus: {
      waterSpreadNotes: 'Exhibits pronounced multi-year and seasonal water-spread oscillations observable across 2000–2026 Landsat & Sentinel-2 archives.',
      historicalTrends: 'Experienced severe low-storage years (e.g., 2015–2016) followed by full-reservoir-level spills in high-monsoon years (2020–2022).',
      vegetationCondition: 'Riparian grasslands and agricultural margins around western and northern arms.',
      surroundingDevelopment: 'Rapid peri-urban real estate growth along Outer Ring Road (ORR), Kokapet, and Narsingi corridors.',
      knownPollutionIssues: 'Catchment runoff concerns regarding residential layouts and commercial establishments in the 10 km protection belt.'
    },
    conservationInfo: {
      designation: 'HMWSSB Drinking Water Reservoir · G.O. 111 Catchment Zone',
      initiatives: [
        'G.O.Ms.No. 111 (1996) catchment conservation zone limiting polluting industries within 10 km of FTL',
        'HMWSSB & HYDRAA FTL boundary pillar surveys and encroachment removal drives',
        'Gandipet Landscape Park eco-restoration downstream of dam'
      ],
      concerns: [
        'Regulatory debates and construction pressures following G.O. 111 policy shifts',
        'Loss of feeder channels (vagus) in upstream Rangareddy villages'
      ],
      restorationActivities: [
        'Ongoing FTL pillar re-verification and feeder nala clearance by irrigation & municipal authorities'
      ]
    },
    officialReferences: [
      {
        title: 'Hyderabad Metropolitan Water Supply & Sewerage Board (HMWSSB)',
        institution: 'HMWSSB, Government of Telangana',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hyderabadwater.gov.in/',
        notes: 'Reservoir levels, drinking water supply records, and dam maintenance.'
      },
      {
        title: 'Telangana Irrigation & CAD Department',
        institution: 'Government of Telangana',
        year: '2024',
        type: 'Government Record',
        url: 'https://irrigation.telangana.gov.in/',
        notes: 'Reservoir hydrology, FTL benchmarks, and flood regulation.'
      }
    ]
  },
  {
    id: 'himayat-sagar',
    name: 'Himayat Sagar',
    alternateNames: ['Himayatsagar Reservoir'],
    location: 'Rajendranagar / Himayatsagar, South-West Hyderabad',
    mandalDistrict: 'Rajendranagar / Moinabad, Rangareddy District',
    basinZone: 'Upper Musi / Osmansagar',
    coordinates: { lat: 17.3267, lng: 78.3567 },
    bbox: [78.315, 17.295, 78.395, 17.358],
    documentedSurfaceAreaHa: 3400,
    documentedAreaSource: 'HMWSSB / Telangana Irrigation Department (~34 sq km catchment reservoir extent at FTL)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: 537.5,
      officialFtlShapefileLoaded: false,
      notes: 'Twin reservoir to Osman Sagar; FTL 1,763.5 ft (~537.5 m); subject to catchment protection norms.'
    },
    historicalBackground:
      'Built in 1927 across the Esi (Isa) River, a tributary of the Musi River, named after Azam Jah (Himayat Ali Khan).',
    originAndSignificance:
      'Constructed alongside Osman Sagar for flood mitigation and potable water supply to Hyderabad.',
    geographicalDetails:
      'Situated south-east of Osman Sagar along the Outer Ring Road; fed by Esi river catchment spanning Moinabad and Shamshabad mandals.',
    environmentalStatus: {
      waterSpreadNotes: 'High sensitivity to monsoon variability; dramatic water-area contrast visible between 2016 drought and 2020–2023 post-monsoon scenes.',
      historicalTrends: 'Significant shoreline fluctuations tracked reliably in Landsat 5/7/8/9 archives since 2000.',
      vegetationCondition: 'Semi-arid scrub, agricultural fields, and emerging peri-urban plantations.',
      surroundingDevelopment: 'Outer Ring Road interchange, Rajendranagar institutional belt, and expanding layouts along Shamshabad corridor.',
      knownPollutionIssues: 'Agricultural runoff and unsewered peri-urban settlements in upstream catchment villages.'
    },
    conservationInfo: {
      designation: 'HMWSSB Drinking Water Reservoir · Twin Flood Control Dam',
      initiatives: [
        'Joint Osman Sagar–Himayat Sagar catchment protection monitoring',
        'Feeder stream restoration and FTL perimeter inspections'
      ],
      concerns: [
        'Plotted layouts and farmhouses encroaching near upper catchment floodplains',
        'Siltation reducing live storage capacity over decades'
      ],
      restorationActivities: [
        'Periodic desilting proposals and buffer-zone demarcation drives'
      ]
    },
    officialReferences: [
      {
        title: 'HMWSSB Reservoir Storage & Water Supply Portal',
        institution: 'HMWSSB, Government of Telangana',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hyderabadwater.gov.in/',
        notes: 'Official reservoir FTL and storage monitoring.'
      },
      {
        title: 'Telangana State Remote Sensing Applications Centre (TGRAC)',
        institution: 'Government of Telangana',
        year: '2024',
        type: 'Research / Atlas',
        url: 'https://trac.telangana.gov.in/',
        notes: 'State geospatial waterbody mapping and land-use inventory.'
      }
    ]
  },
  {
    id: 'mir-alam-tank',
    name: 'Mir Alam Tank',
    alternateNames: ['Mir Alam Cheruvu'],
    location: 'Bahadurpura, Old City South Hyderabad',
    mandalDistrict: 'Bahadurpura Mandal, Hyderabad District',
    basinZone: 'Musi Central',
    coordinates: { lat: 17.3514, lng: 78.4394 },
    bbox: [78.423, 17.338, 78.457, 17.363],
    documentedSurfaceAreaHa: 162,
    documentedAreaSource: 'HMDA / Irrigation Records (~162 ha / 400 acres historical tank extent)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified under HMDA Lake Protection Committee; northern/western fringes adjacent to Nehru Zoological Park.'
    },
    historicalBackground:
      'Constructed in 1804–1806 by French engineers for Mir Alam Bahadur, Prime Minister of Hyderabad State under Nizam Sikandar Jah, featuring a famous multi-arch masonry bund.',
    originAndSignificance:
      'Architectural engineering marvel with 21 semi-circular arches forming the dam wall; served as a primary water source prior to Osman Sagar.',
    geographicalDetails:
      'Bordered by Nehru Zoological Park along its southern/eastern shore and dense urban neighborhoods (Shastripuram, Rajendranagar, Tadban) along other margins.',
    environmentalStatus: {
      waterSpreadNotes: 'Substantial aquatic weed coverage frequently obscures open water surface in optical satellite scenes.',
      historicalTrends: 'Perimeter shrinkage and heavy eutrophication observable in multi-decadal imagery.',
      vegetationCondition: 'Persistent water hyacinth infestation across shallow western arms.',
      surroundingDevelopment: 'Dense low-to-mid-rise residential zones on northern/western sides; protected zoo forest cover on southern edge.',
      knownPollutionIssues: 'Chronic untreated domestic sewage inflows and industrial runoff from Katedan / Shastripuram areas.'
    },
    conservationInfo: {
      designation: 'Heritage Multi-Arch Tank · HMDA Protected Lake',
      initiatives: [
        'TSPCB & GHMC sewage diversion and STP construction initiatives',
        'Nehru Zoological Park wetland buffer management'
      ],
      concerns: [
        'Severe eutrophication and dissolved oxygen depletion impacting avian habitat',
        'Solid waste dumping and peripheral encroachment along inlet nalas'
      ],
      restorationActivities: [
        'Planned STP capacity upgrades under Musi Riverfront & lake rejuvenation programs'
      ]
    },
    officialReferences: [
      {
        title: 'HMDA Heritage & Lake Conservation Records',
        institution: 'HMDA',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Notified urban lake registry.'
      },
      {
        title: 'TSPCB Lake Water Quality Bulletin',
        institution: 'Telangana Pollution Control Board',
        year: '2024',
        type: 'Regulatory / Legal',
        url: 'https://tspcb.cgg.gov.in/',
        notes: 'BOD/COD/DO water quality monitoring records.'
      }
    ]
  },
  {
    id: 'safilguda-lake',
    name: 'Safilguda Lake',
    alternateNames: ['Mini Tank Bund', 'Nadimi Cheruvu'],
    location: 'Safilguda / Malkajgiri, North-East Hyderabad',
    mandalDistrict: 'Malkajgiri Mandal, Medchal-Malkajgiri District',
    basinZone: 'North Hyderabad / Medchal',
    coordinates: { lat: 17.4624, lng: 78.5359 },
    bbox: [78.529, 17.456, 78.543, 17.468],
    documentedSurfaceAreaHa: 24,
    documentedAreaSource: 'GHMC / HMDA Lake Records (~24 ha)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified GHMC/HMDA urban lake with perimeter bund walkway ("Mini Tank Bund").'
    },
    historicalBackground:
      'Traditional irrigation tank ("Nadimi Cheruvu") serving Malkajgiri and Safilguda villages before suburban integration into Greater Hyderabad.',
    originAndSignificance:
      'Important urban groundwater recharge body and neighborhood ecological park featuring a central island supporting roosting birds.',
    geographicalDetails:
      'Compact urban tank surrounded by residential colonies (Safilguda, Anandbagh, Krupa Complex) and Secunderabad railway corridor nearby.',
    environmentalStatus: {
      waterSpreadNotes: 'Small surface area (~24 ha) requires high-resolution Sentinel-2 (10 m) or aerial Wayback imagery for shoreline tracking.',
      historicalTrends: 'Bund strengthening and park development altered shoreline geometry around 2010–2018.',
      vegetationCondition: 'Treeline island in center; periodic algal blooms in dry months.',
      surroundingDevelopment: 'Completely urbanized residential perimeter.',
      knownPollutionIssues: 'Stormwater drain mixing with domestic wastewater in surrounding colonies.'
    },
    conservationInfo: {
      designation: 'GHMC Mini Tank Bund · Urban Ecological Park',
      initiatives: [
        'GHMC Mission Kakatiya / urban lake beautification and bund strengthening',
        'Community clean-up drives around Safilguda park'
      ],
      concerns: [
        'Loss of natural feeder channels due to dense residential paving',
        'Localized sewage ingress during peak dry season'
      ],
      restorationActivities: [
        'Walkway fencing, desilting, and periodic weed clearance by GHMC'
      ]
    },
    officialReferences: [
      {
        title: 'GHMC Lakes & Urban Forestry Portal',
        institution: 'Greater Hyderabad Municipal Corporation (GHMC)',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.ghmc.gov.in/',
        notes: 'Municipal maintenance and lake park oversight.'
      }
    ]
  },
  {
    id: 'saroornagar-lake',
    name: 'Saroornagar Lake',
    alternateNames: ['Saroornagar Cheruvu'],
    location: 'Saroornagar / LB Nagar, South-East Hyderabad',
    mandalDistrict: 'Saroornagar Mandal, Rangareddy District',
    basinZone: 'East Hyderabad / Uppal',
    coordinates: { lat: 17.3556, lng: 78.5269 },
    bbox: [78.517, 17.347, 78.537, 17.365],
    documentedSurfaceAreaHa: 39,
    documentedAreaSource: 'HMDA / HUDA Conservation Records (~39–40 ha current bunded area; historically larger)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA lake; historically reduced from larger 17th-century irrigation tank footprint prior to HUDA/HMDA bunding.'
    },
    historicalBackground:
      'Built in 1626 during the Qutb Shahi dynasty for agricultural irrigation and drinking water for Saroornagar.',
    originAndSignificance:
      'One of the major heritage tanks in eastern/south-eastern Hyderabad, adjacent to Victoria Memorial Home and Priyadarshini Park.',
    geographicalDetails:
      'Located just north of NH-65 (Hyderabad–Vijayawada highway) in densely populated Dilsukhnagar–LB Nagar urban belt.',
    environmentalStatus: {
      waterSpreadNotes: 'Frequent dense water hyacinth mats affect optical water classification.',
      historicalTrends: 'Severe catchment urbanization over the past 30 years.',
      vegetationCondition: 'Heavy macrophyte growth and peripheral reeds.',
      surroundingDevelopment: 'High-density residential and commercial zones on all sides.',
      knownPollutionIssues: 'Eutrophication from domestic sewage inflows; STP installed near eastern flank.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · HUDA Urban Restoration Site',
      initiatives: [
        'Installation of 2.5 MLD STP and wetland treatment beds (previously under HUDA)',
        'Priyadarshini Park recreational buffer along western bund'
      ],
      concerns: [
        'High organic load exceeding existing treatment capacity during wet weather',
        'Buffer zone pressure from dense commercial sprawl'
      ],
      restorationActivities: [
        'GHMC hyacinth harvesting and perimeter fencing maintenance'
      ]
    },
    officialReferences: [
      {
        title: 'HMDA Lake Protection Portal',
        institution: 'HMDA',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Notified lake inventory.'
      },
      {
        title: 'TSPCB Environmental Status Reports',
        institution: 'Telangana Pollution Control Board',
        year: '2024',
        type: 'Regulatory / Legal',
        url: 'https://tspcb.cgg.gov.in/',
        notes: 'Lake water quality monitoring.'
      }
    ]
  },
  {
    id: 'kapra-lake',
    name: 'Kapra Lake',
    alternateNames: ['Oora Cheruvu (Kapra)'],
    location: 'Kapra / Sainikpuri / AS Rao Nagar, North-East Hyderabad',
    mandalDistrict: 'Kapra Mandal, Medchal-Malkajgiri District',
    basinZone: 'North Hyderabad / Medchal',
    coordinates: { lat: 17.4936, lng: 78.5628 },
    bbox: [78.554, 17.486, 78.573, 17.501],
    documentedSurfaceAreaHa: 45,
    documentedAreaSource: 'HMDA / Citizen-Municipal Lake Surveys (~45 ha notified area; reduced effective spread)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA lake; active citizen and municipal monitoring regarding boundary demarcation.'
    },
    historicalBackground:
      'Traditional chain-of-tanks reservoir in the Kapra–Sainikpuri watershed linked historically to downstream tanks.',
    originAndSignificance:
      'Vital urban wetland and groundwater recharge reservoir for Sainikpuri, Yapral, and AS Rao Nagar.',
    geographicalDetails:
      'Bounded by Sainikpuri and Kapra residential neighborhoods; exhibits seasonal drying in severe drought years and rapid refill in monsoon.',
    environmentalStatus: {
      waterSpreadNotes: 'Satellite history reveals sharp wet-vs-dry season oscillation and reed encroachment along northern shallow margins.',
      historicalTrends: 'Significant built-up expansion in immediate watershed between 2005 and 2024.',
      vegetationCondition: 'Extensive emergent marsh vegetation and floating weeds in eastern basin.',
      surroundingDevelopment: 'Suburban residential layouts, schools, and road infrastructure along perimeter.',
      knownPollutionIssues: 'Untreated sewage ingress from adjacent colonies and construction debris dumping reports.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · Active Citizen Stewardship',
      initiatives: [
        'Community-led "Save Kapra Lake" cleanups and birding documentation',
        'GHMC & Irrigation Dept FTL survey and bund reinforcement proposals'
      ],
      concerns: [
        'Dumping of construction and demolition (C&D) waste along buffer edges',
        'Siltation and sewage inflow reducing potable groundwater quality nearby'
      ],
      restorationActivities: [
        'Periodic de-weeding and proposed STP diversion under GHMC lake rejuvenation'
      ]
    },
    officialReferences: [
      {
        title: 'GHMC & HMDA Lake Demarcation Registry',
        institution: 'GHMC / HMDA',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.ghmc.gov.in/',
        notes: 'Municipal lake records and FTL survey oversight.'
      }
    ]
  },
  {
    id: 'ameenpur-lake',
    name: 'Ameenpur Lake',
    alternateNames: ['Pedda Cheruvu (Ameenpur)'],
    location: 'Ameenpur, North-West Hyderabad',
    mandalDistrict: 'Ameenpur Mandal, Sangareddy District',
    basinZone: 'West / IT Corridor',
    coordinates: { lat: 17.5197, lng: 78.3283 },
    bbox: [78.313, 17.509, 78.343, 17.530],
    documentedSurfaceAreaHa: 93,
    documentedAreaSource: 'Telangana State Biodiversity Board Gazette Notification (~93.15 acres / ~37.7 ha core notified BHS; ~93 ha full tank spread)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'First urban waterbody in India declared a Biodiversity Heritage Site (2016) under Section 37 of the Biological Diversity Act, 2002.'
    },
    historicalBackground:
      'Over 300-year-old man-made tank constructed during the Qutb Shahi period for agricultural irrigation.',
    originAndSignificance:
      'Nationally recognized Biodiversity Heritage Site supporting over 250 resident and migratory bird species (including flamingos, pelicans, and painted storks).',
    geographicalDetails:
      'Located north of Miyapur–Patancheru corridor; divided by bunds into shallow wetland pockets ideal for wading birds.',
    environmentalStatus: {
      waterSpreadNotes: 'Clear water/wetland mosaic detectable in 10 m Sentinel-2 imagery; sensitive to surrounding apartment construction.',
      historicalTrends: 'Dramatic surrounding urban growth post-2014 from Patancheru/Beeramguda expansion.',
      vegetationCondition: 'Rich wetland macrophytes, reed beds, and rocky scrub islands.',
      surroundingDevelopment: 'Rapidly expanding gated communities and industrial corridors (Bollaram/Patancheru nearby).',
      knownPollutionIssues: 'Industrial/domestic sewage contamination threats and illegal residential encroachment near buffer zones.'
    },
    conservationInfo: {
      designation: 'Biodiversity Heritage Site (Section 37, Biological Diversity Act 2002)',
      initiatives: [
        '2016 Telangana State Biodiversity Board BHS Notification',
        'HYDRAA & Revenue Department anti-encroachment demolition drives (2024)',
        'Telangana Forest Department & NGO bird biodiversity monitoring'
      ],
      concerns: [
        'Encroachment of FTL and buffer zone by real estate developments',
        'Industrial effluent runoff from nearby Patancheru–Bollaram belt'
      ],
      restorationActivities: [
        'Protection committees under State Biodiversity Board and ongoing FTL boundary enforcement'
      ]
    },
    officialReferences: [
      {
        title: 'Biodiversity Heritage Sites of India — Ameenpur Lake',
        institution: 'National Biodiversity Authority (NBA), Government of India',
        year: '2024',
        type: 'Government Record',
        url: 'http://nbaindia.org/content/106/29/1/bhs.html',
        notes: 'Official national BHS registry listing Ameenpur Lake.'
      },
      {
        title: 'Telangana State Biodiversity Board',
        institution: 'Government of Telangana',
        year: '2024',
        type: 'Government Record',
        url: 'https://tsbiodiversity.telangana.gov.in/',
        notes: 'State gazette notifications and ecological management plans.'
      }
    ]
  },
  {
    id: 'fox-sagar',
    name: 'Fox Sagar',
    alternateNames: ['Jeedimetla Cheruvu', 'Kolla Cheruvu'],
    location: 'Jeedimetla / Kompally, North Hyderabad',
    mandalDistrict: 'Quthbullapur Mandal, Medchal-Malkajgiri District',
    basinZone: 'North Hyderabad / Medchal',
    coordinates: { lat: 17.5236, lng: 78.4728 },
    bbox: [78.458, 17.510, 78.488, 17.537],
    documentedSurfaceAreaHa: 140,
    documentedAreaSource: 'HMDA / Irrigation Records (~140–200 ha historical extent; second largest in north Hyderabad)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA lake; northern and eastern margins subjected to recurring FTL/buffer surveys.'
    },
    historicalBackground:
      'Built in 1897 during the Nizam era (named after British Resident Sir George Fox / local engineering works) as a major irrigation tank in Jeedimetla.',
    originAndSignificance:
      'Historically one of the largest reservoirs in northern Hyderabad, feeding agricultural lands toward Alwal and Medchal.',
    geographicalDetails:
      'Located between Kompally (NH-44) and Jeedimetla Industrial Estate; surrounded by mixed industrial and residential land uses.',
    environmentalStatus: {
      waterSpreadNotes: 'Multi-decade Landsat comparisons show pronounced shrinkage along shallow western and southern tails.',
      historicalTrends: 'Industrialization of Jeedimetla (since 1970s–2000s) and residential sprawl in Kompally transformed its catchment.',
      vegetationCondition: 'Heavy aquatic weed growth and shoreline marsh encroachment.',
      surroundingDevelopment: 'Jeedimetla Industrial Area to the south-west and dense residential apartments to the north/east.',
      knownPollutionIssues: 'Industrial effluent and untreated domestic sewage discharge documented in TSPCB/NGT proceedings.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · Critical Industrial-Interface Waterbody',
      initiatives: [
        'TSPCB industrial effluent compliance monitoring in Jeedimetla catchment',
        'HMDA / Irrigation Dept FTL boundary demarcation surveys'
      ],
      concerns: [
        'Industrial chemical contamination and illegal dumping',
        'Physical shrinkage of western tail-end water spread'
      ],
      restorationActivities: [
        'Effluent treatment enforcement and periodic municipal bund repairs'
      ]
    },
    officialReferences: [
      {
        title: 'Telangana Pollution Control Board — Industrial & Lake Monitoring',
        institution: 'TGPCB / TSPCB',
        year: '2024',
        type: 'Regulatory / Legal',
        url: 'https://tspcb.cgg.gov.in/',
        notes: 'Monitoring of industrial clusters and nearby waterbodies.'
      },
      {
        title: 'HMDA Lake Protection Registry',
        institution: 'HMDA',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Notified lake FTL records.'
      }
    ]
  },
  {
    id: 'nalla-cheruvu',
    name: 'Nalla Cheruvu',
    alternateNames: ['Nalla Cheruvu (Uppal)'],
    location: 'Uppal, East Hyderabad (note: distinct from Kukatpally Nalla Cheruvu)',
    mandalDistrict: 'Uppal Mandal, Medchal-Malkajgiri District',
    basinZone: 'East Hyderabad / Uppal',
    coordinates: { lat: 17.3924, lng: 78.5567 },
    bbox: [78.546, 17.384, 78.567, 17.400],
    documentedSurfaceAreaHa: 30,
    documentedAreaSource: 'HMDA / GHMC Uppal Lake Records (~30 ha)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA/GHMC lake in Uppal corridor; separate from Nalla Cheruvu in Kukatpally.'
    },
    historicalBackground:
      'Traditional tank in the Uppal–Ramanthapur–Musi sub-basin cascade draining south toward the Musi River.',
    originAndSignificance:
      'Key flood-retention tank in eastern Hyderabad mitigating stormwater flooding along Warangal Highway (NH-163).',
    geographicalDetails:
      'Located south of Uppal Metro corridor near Uppal Bhagayath and Nagole road network.',
    environmentalStatus: {
      waterSpreadNotes: 'Frequently covered by dense water hyacinth; open water fluctuates with monsoon and STP discharges.',
      historicalTrends: 'Rapid urban densification across Uppal and Nagole since 2005.',
      vegetationCondition: 'Dense invasive macrophytes and peripheral marsh.',
      surroundingDevelopment: 'Urban residential layouts, metro corridor, and commercial arterials.',
      knownPollutionIssues: 'High domestic sewage inflow and solid waste dumping along approach roads.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · East Hyderabad Flood Buffer',
      initiatives: [
        'GHMC STP interception planning in Uppal–Nagole basin',
        'Bund protection and stormwater drain separation efforts'
      ],
      concerns: [
        'Encroachment of surplus weir and feeder channels causing urban flooding',
        'Severe eutrophication'
      ],
      restorationActivities: [
        'Proposed rejuvenation under state urban lake restoration program'
      ]
    },
    officialReferences: [
      {
        title: 'GHMC Lakes Division',
        institution: 'Greater Hyderabad Municipal Corporation',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.ghmc.gov.in/',
        notes: 'Uppal circle lake monitoring.'
      }
    ]
  },
  {
    id: 'neknampur-lake',
    name: 'Neknampur Lake',
    alternateNames: ['Ibrahimbagh / Neknampur Cheruvu'],
    location: 'Neknampur / Manikonda, West Hyderabad',
    mandalDistrict: 'Gandipet Mandal, Rangareddy District',
    basinZone: 'West / IT Corridor',
    coordinates: { lat: 17.3917, lng: 78.3742 },
    bbox: [78.366, 17.384, 78.383, 17.399],
    documentedSurfaceAreaHa: 34,
    documentedAreaSource: 'HMDA / Irrigation Records (~34 ha / ~85–100 acres historical extent)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA lake; notable for citizen-led floating treatment wetlands.'
    },
    historicalBackground:
      'Qutb Shahi-era tank located near Golconda Fort and Ibrahimbagh, historically linked to nearby agricultural lands.',
    originAndSignificance:
      'Nationally recognized case study in citizen-municipal floating treatment wetland (FTW) bioremediation.',
    geographicalDetails:
      'Nestled amidst high-density Manikonda, Alkapur Township, and Puppalguda residential growth.',
    environmentalStatus: {
      waterSpreadNotes: 'Optical imagery captures both open water restoration zones and surrounding construction intensity.',
      historicalTrends: 'Surrounded by explosive residential apartment construction between 2010 and 2025.',
      vegetationCondition: 'Engineered floating treatment wetlands (vetiver, canna, bulrush) alongside natural shoreline vegetation.',
      surroundingDevelopment: 'High-rise residential apartments encircling buffer zone.',
      knownPollutionIssues: 'Untreated sewage inflows from Manikonda/Puppalguda residential colonies.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · Floating Treatment Wetland Demonstration Site',
      initiatives: [
        'India’s largest citizen-initiated Floating Treatment Wetland (FTW) installation (2018) with HMDA & NGOs',
        'Community water quality testing and wetland bird habitat restoration'
      ],
      concerns: [
        'Ongoing raw sewage inflow volumes from unsewered high-rise developments',
        'Buffer-zone construction pressure'
      ],
      restorationActivities: [
        'Maintenance of floating wetland islands and sewage diversion works'
      ]
    },
    officialReferences: [
      {
        title: 'HMDA Lake Rejuvenation & CSR Initiatives',
        institution: 'HMDA',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Neknampur restoration documentation.'
      },
      {
        title: 'Central Pollution Control Board — Urban Wetland Bioremediation',
        institution: 'CPCB, Government of India',
        year: '2023',
        type: 'Research / Atlas',
        url: 'https://cpcb.nic.in/',
        notes: 'Reference guidelines on constructed & floating wetlands.'
      }
    ]
  },
  {
    id: 'pedda-cheruvu',
    name: 'Pedda Cheruvu',
    alternateNames: ['Nacharam Pedda Cheruvu'],
    location: 'Nacharam / Mallapur, East Hyderabad',
    mandalDistrict: 'Uppal Mandal, Medchal-Malkajgiri District',
    basinZone: 'East Hyderabad / Uppal',
    coordinates: { lat: 17.4256, lng: 78.5536 },
    bbox: [78.545, 17.419, 78.562, 17.433],
    documentedSurfaceAreaHa: 31,
    documentedAreaSource: 'HMDA / Nacharam Lake Records (~31 ha)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA lake in Nacharam industrial-residential zone.'
    },
    historicalBackground:
      'Historical village irrigation tank of Nacharam, part of the eastern Musi tributary cascade.',
    originAndSignificance:
      'Hydrologically connects industrial Nacharam–Mallapur zones toward Ramanthapur and Musi catchment.',
    geographicalDetails:
      'Located between Nacharam Industrial Development Area (IDA) and residential Mallapur/Habsiguda corridors.',
    environmentalStatus: {
      waterSpreadNotes: 'Shoreline heavily modified by bunds and adjacent industrial/residential plots.',
      historicalTrends: 'Long-term industrial watershed transformation documented from 1980s onward.',
      vegetationCondition: 'Dense weed growth and stressed riparian vegetation.',
      surroundingDevelopment: 'Industrial estates, warehouses, and dense residential pockets.',
      knownPollutionIssues: 'Industrial effluent and municipal sewage pollution noted in TSPCB inspections.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · Industrial-Urban Interface',
      initiatives: [
        'TSPCB industrial effluent monitoring in Nacharam–Mallapur IDA',
        'STP diversion planning under GHMC'
      ],
      concerns: [
        'Chemical effluent and heavy metal contamination risks',
        'Solid waste dumping and perimeter encroachment'
      ],
      restorationActivities: [
        'Proposed bund reinforcement and sewage interception'
      ]
    },
    officialReferences: [
      {
        title: 'TSPCB Industrial Catchment Water Monitoring',
        institution: 'Telangana Pollution Control Board',
        year: '2024',
        type: 'Regulatory / Legal',
        url: 'https://tspcb.cgg.gov.in/',
        notes: 'Industrial zone surface water monitoring.'
      }
    ]
  },
  {
    id: 'ramanthapur-lake',
    name: 'Ramanthapur Lake',
    alternateNames: ['Ramanthapur Pedda Cheruvu'],
    location: 'Ramanthapur, East Hyderabad',
    mandalDistrict: 'Uppal Mandal, Medchal-Malkajgiri District',
    basinZone: 'East Hyderabad / Uppal',
    coordinates: { lat: 17.3992, lng: 78.5364 },
    bbox: [78.529, 17.393, 78.544, 17.405],
    documentedSurfaceAreaHa: 14,
    documentedAreaSource: 'GHMC / HMDA Lake Inventory (~14 ha)',
    ftlStatus: {
      notified: 'Partial / Under Survey',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Urban tank facing severe historic shrinkage; subject to GHMC & HYDRAA FTL re-verification.'
    },
    historicalBackground:
      'Traditional tank receiving surplus outflows from upstream Nacharam and Habsiguda drainage lines before discharging toward Musi.',
    originAndSignificance:
      'Critical urban stormwater retention basin for Ramanthapur and Amberpet.',
    geographicalDetails:
      'Surrounded by dense residential colonies and major institutional campuses along Ramanthapur Main Road.',
    environmentalStatus: {
      waterSpreadNotes: 'Small surface area; optical scenes often show heavy macrophyte mat rather than open water.',
      historicalTrends: 'Significant reduction in open water spread over 2000–2024 due to encroachment and siltation.',
      vegetationCondition: 'Dominated by water hyacinth and marginal reeds.',
      surroundingDevelopment: 'Dense continuous urban residential fabric.',
      knownPollutionIssues: 'Untreated sewage and stormwater mixing; solid waste accumulation.'
    },
    conservationInfo: {
      designation: 'GHMC Urban Lake · Stormwater Retention Basin',
      initiatives: [
        'GHMC lake restoration and fencing proposals',
        'HYDRAA/revenue encroachment inspection drives'
      ],
      concerns: [
        'Severe reduction of original tank bed area',
        'Flooding risk to surrounding colonies during intense monsoon rainfall'
      ],
      restorationActivities: [
        'Periodic weed clearing and drain desilting'
      ]
    },
    officialReferences: [
      {
        title: 'GHMC Lake Protection & Restoration Inventory',
        institution: 'GHMC',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.ghmc.gov.in/',
        notes: 'Municipal lake inventory.'
      }
    ]
  },
  {
    id: 'alwal-lake',
    name: 'Alwal Lake',
    alternateNames: ['Chinna Rayani Cheruvu', 'Alwal Cheruvu'],
    location: 'Alwal, North Hyderabad',
    mandalDistrict: 'Alwal Mandal, Medchal-Malkajgiri District',
    basinZone: 'North Hyderabad / Medchal',
    coordinates: { lat: 17.5036, lng: 78.4972 },
    bbox: [78.488, 17.496, 78.506, 17.511],
    documentedSurfaceAreaHa: 32,
    documentedAreaSource: 'HMDA / GHMC Alwal Circle Records (~32 ha)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA lake; perimeter bund and idol immersion pond constructed separately.'
    },
    historicalBackground:
      'Historically known as Chinna Rayani Cheruvu, serving agricultural and domestic needs of Alwal and surrounding cantonment areas.',
    originAndSignificance:
      'Major ecological and groundwater anchor for Alwal and Lothkunta neighborhoods.',
    geographicalDetails:
      'Situated east of Medchal Highway (NH-44) near Alwal Rythu Bazaar and Secunderabad Cantonment boundary.',
    environmentalStatus: {
      waterSpreadNotes: 'Exhibits clear seasonal water volume changes and western shoreline weed growth.',
      historicalTrends: 'Residential densification along all perimeter roads between 2005 and 2024.',
      vegetationCondition: 'Moderate shoreline reeds and periodic floating weeds.',
      surroundingDevelopment: 'Mid-density residential colonies and commercial stretches.',
      knownPollutionIssues: 'Domestic wastewater inlets and seasonal immersion impacts (mitigated partly via separate immersion pond).'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · GHMC Bunded Urban Tank',
      initiatives: [
        'Construction of separate Ganesh idol immersion pond to protect main lakebed',
        'GHMC walkway and bund lighting works'
      ],
      concerns: [
        'Sewage diversion gaps during monsoon overflow',
        'Buffer zone pressure from residential subdivisions'
      ],
      restorationActivities: [
        'Bund strengthening, fencing, and periodic de-weeding'
      ]
    },
    officialReferences: [
      {
        title: 'HMDA & GHMC Alwal Circle Lake Records',
        institution: 'HMDA / GHMC',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Notified lake and bund works registry.'
      }
    ]
  },
  {
    id: 'malkam-cheruvu',
    name: 'Malkam Cheruvu',
    alternateNames: ['Malkam Tank'],
    location: 'Raidurg / Shaikpet, West Hyderabad',
    mandalDistrict: 'Serilingampally / Shaikpet, Hyderabad–Rangareddy Border',
    basinZone: 'West / IT Corridor',
    coordinates: { lat: 17.4094, lng: 78.3811 },
    bbox: [78.374, 17.404, 78.389, 17.415],
    documentedSurfaceAreaHa: 19,
    documentedAreaSource: 'HMDA / GHMC Raidurgam Lake Records (~19 ha / ~47 acres)',
    ftlStatus: {
      notified: 'Yes',
      ftlElevationMeters: null,
      officialFtlShapefileLoaded: false,
      notes: 'Notified HMDA lake; underwent major CSR-supported ecological restoration (2021–2023).'
    },
    historicalBackground:
      'Traditional tank in the Raidurg–Manikonda watershed along the Old Bombay Highway corridor.',
    originAndSignificance:
      'Prominent public-private lake restoration model adjacent to HITEC City / Financial District IT corridor.',
    geographicalDetails:
      'Located north of Old Mumbai Highway near Biodiversity Junction and Khajaguda.',
    environmentalStatus: {
      waterSpreadNotes: 'Post-2021 restoration visibly cleared heavy hyacinth mats, restoring open water signature in Sentinel-2 imagery.',
      historicalTrends: 'Transformed from severely degraded weed-choked tank (2015–2019) to rehabilitated eco-park (2022–2026).',
      vegetationCondition: 'Restored native riparian landscaping, floating wetlands, and reed beds.',
      surroundingDevelopment: 'High-rise IT parks, commercial towers, and arterial flyovers.',
      knownPollutionIssues: 'Urban stormwater runoff management remains critical during heavy rain events.'
    },
    conservationInfo: {
      designation: 'HMDA Notified Lake · Rehabilitated Urban Eco-Park',
      initiatives: [
        'HMDA / GHMC & CSR-partnered desilting, STP diversion, and biodiversity park restoration',
        'Floating wetland rafts and native flora plantation along shoreline'
      ],
      concerns: [
        'Maintaining STP performance and preventing stormwater bypass during peak monsoon',
        'High surrounding traffic and impervious surface runoff'
      ],
      restorationActivities: [
        'Complete perimeter bunding, bio-remediation, and dedicated sewage treatment infrastructure'
      ]
    },
    officialReferences: [
      {
        title: 'HMDA Urban Lake Rejuvenation Initiatives',
        institution: 'HMDA',
        year: '2024',
        type: 'Government Record',
        url: 'https://www.hmda.gov.in/',
        notes: 'Documentation of CSR-partnered lake restoration.'
      },
      {
        title: 'National Wetland Atlas — Telangana',
        institution: 'Space Applications Centre (ISRO)',
        year: '2021',
        type: 'Research / Atlas',
        url: 'https://www.sac.gov.in/',
        notes: 'ISRO national wetland geospatial inventory.'
      }
    ]
  }
];

export function getLakeById(id: string): LakeRecord | undefined {
  return HYDERABAD_LAKES.find((l) => l.id === id);
}
