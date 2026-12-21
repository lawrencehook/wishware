// Popularity ordering for Wishware's 1,025-work catalog (read by music/build.js).
//
// 1. TOP_WORKS lists the most universally recognized individual pieces in rank order,
//    synthesized from streaming/YouTube reach (see music/README.md) and standard
//    classical repertoire recognition. Each entry is "<folder>:<movementIndex>".
// 2. COMPOSER_VIEWS records 2025 annual English Wikipedia pageviews per composer,
//    used alongside featured-shelf placement, piece-level briefs, and movement index
//    to rank the remaining deep-catalog works smoothly from #121 to #964.

const TOP_WORKS = [
    // Tier 1 — Universal household icons (1–25)
    'beethoven-fur-elise-woo-59:0',                     // Für Elise
    'beethoven-sonata-14:0',                            // “Moonlight” Sonata (I. Adagio sostenuto)
    'vivaldi-spring:0',                                 // The Four Seasons — Spring (I. Allegro)
    'pachelbel-canon-in-d:0',                           // Canon in D
    'debussy-suite-bergamasque:2',                      // Clair de lune
    'chopin-three-nocturnes-op-9:1',                    // Nocturne in E-flat major, Op. 9 No. 2
    'satie-gymnopedie-no-1:0',                          // Gymnopédie No. 1
    'bach-cello-suite-no-1:0',                          // Cello Suite No. 1: Prelude
    'mozart-eine-kleine-nachtmusik:0',                  // Eine kleine Nachtmusik: I. Allegro
    'bach-toccata-and-fugue-bwv-565:0',                 // Toccata and Fugue in D minor
    'mozart-piano-sonatas:2',                           // Rondo alla turca (Turkish March)
    'beethoven-symphony-no-5-piano:0',                  // Symphony No. 5 (opening)
    'bach-well-tempered-clavier-1:0',                   // WTC Book I: Prelude in C major, BWV 846
    'grieg-peer-gynt-suite-no-1:1',                     // In the Hall of the Mountain King
    'bach-air-bwv-1068:0',                              // Air on the G String (BWV 1068)
    'beethoven-ode-to-joy:0',                           // Ode to Joy (Symphony No. 9)
    'liszt-la-campanella:0',                            // La campanella
    'tchaikovsky-swan-lake-theme:0',                    // Swan Lake: Scene (Swan Theme)
    'mozart-lacrimosa:0',                               // Requiem: Lacrimosa
    'chopin-fantaisie-impromptu-op-66:0',               // Fantaisie-Impromptu, Op. 66
    'liszt-liebestraume-s-541:0',                       // Liebestraum No. 3
    'tchaikovsky-dance-of-the-sugar-plum-fairy:0',      // Dance of the Sugar Plum Fairy
    'grieg-morning-mood:0',                             // Morning Mood (Peer Gynt)
    'vivaldi-winter:0',                                 // The Four Seasons — Winter (I. Allegro non molto)
    'saint-saens-the-swan:0',                           // The Swan (Carnival of the Animals)
    'schubert-ave-maria-d-839:0',                       // Ave Maria, D. 839
    'tchaikovsky-waltz-of-the-flowers:0',               // Waltz of the Flowers
    'strauss-blue-danube:0',                            // The Blue Danube
    'bizet-carmen-habanera:0',                          // Carmen: Habanera
    'gershwin-rhapsody-in-blue:0',                      // Rhapsody in Blue
    'joplin-the-entertainer:0',                         // The Entertainer

    // Tier 2 — Celebrated concert & popular staples (26–60)
    'brahms-hungarian-dance-no-5:0',                    // Hungarian Dance No. 5
    'liszt-hungarian-rhapsody-no-2:0',                  // Hungarian Rhapsody No. 2
    'chopin-nocturne-in-c-sharp-minor-op-posth:0',      // Nocturne in C-sharp minor, Op. posth.
    'joplin-maple-leaf-rag:0',                          // Maple Leaf Rag
    'handel-hallelujah-chorus:0',                       // Messiah: Hallelujah Chorus
    'mendelssohn-wedding-march:0',                      // Wedding March
    'offenbach-can-can:0',                              // Infernal Galop (Can-Can)
    'rimsky-korsakov-flight-of-the-bumblebee:0',        // Flight of the Bumblebee
    'puccini-nessun-dorma:0',                           // Turandot: Nessun dorma
    'elgar-pomp-and-circumstance-no-1:0',               // Pomp and Circumstance No. 1
    'wagner-bridal-chorus:0',                           // Lohengrin: Bridal Chorus
    'verdi-la-donna-e-mobile:0',                        // Rigoletto: La donna è mobile
    'paganini-caprice-no-24:0',                         // Caprice No. 24
    'sousa-stars-and-stripes-forever:0',                // The Stars and Stripes Forever
    'elgar-nimrod:0',                                   // Enigma Variations: Nimrod
    'puccini-o-mio-babbino-caro:0',                     // O mio babbino caro
    'verdi-brindisi:0',                                 // La traviata: Brindisi
    'bizet-carmen-prelude:0',                           // Carmen: Prelude
    'mahler-symphony-5-adagietto:0',                    // Symphony No. 5: Adagietto
    'wagner-liebestod:0',                               // Tristan und Isolde: Liebestod
    'rimsky-korsakov-scheherazade:0',                   // Scheherazade
    'offenbach-barcarolle:0',                           // Tales of Hoffmann: Barcarolle
    'borodin-polovtsian-dances:0',                      // Polovtsian Dances
    'brahms-wiegenlied-op-49-no-4:0',                   // Brahms's Lullaby (Wiegenlied)
    'satie-gnossiennes-nos-13:0',                       // Gnossienne No. 1
    'mozart-sonata-k-545:0',                            // Piano Sonata No. 16 in C (“Sonata facile”)
    'beethoven-sonata-14:2',                            // “Moonlight” Sonata (III. Presto agitato)
    'chopin-minute-waltz-op-64-no-1:0',                 // “Minute” Waltz, Op. 64 No. 1
    'bach-goldberg-variationen-bwv-988:0',              // Goldberg Variations: Aria
    'rachmaninoff-morceaux-de-fantaisie-op-3:0',        // Prelude in C-sharp minor, Op. 3 No. 2
    'handel-sarabande-hwv-437:0',                       // Sarabande in D minor, HWV 437
    'mozart-piano-concerto-no-21-andante:0',            // Piano Concerto No. 21: Andante
    'mozart-symphony-no-40-theme:0',                    // Symphony No. 40: opening theme
    'debussy-premiere-arabesque:0',                     // Arabesque No. 1
    'debussy-reverie:0',                                // Rêverie
    'chopin-four-ballades:0',                           // Ballade No. 1 in G minor, Op. 23
    'tchaikovsky-dance-of-the-little-swans:0',          // Dance of the Little Swans
    'schumann-kinderszenen:6',                          // Träumerei (Kinderszenen)
    'handel-passacaglia-hwv-432:0',                     // Passacaglia in G minor, HWV 432
    'vivaldi-summer:2',                                 // The Four Seasons — Summer (III. Presto)
    'faure-pavane-op-50:0',                             // Pavane, Op. 50
    'schubert-piano-trio-no-2-andante:0',               // Piano Trio No. 2: II. Andante con moto
    'vivaldi-winter:1',                                 // The Four Seasons — Winter (II. Largo)
    'vivaldi-autumn:0',                                 // The Four Seasons — Autumn (I. Allegro)
    'saint-saens-danse-macabre:0',                      // Danse macabre (piano theme)
    'beethoven-emperor-adagio:0',                       // Piano Concerto No. 5 (“Emperor”): II. Adagio
    'faure-apres-un-reve:0',                            // Après un rêve, Op. 7 No. 1
    'purcell-funeral-march:0',                          // Music for the Funeral of Queen Mary: March
    'purcell-cold-song:0',                              // The Cold Song (“What Power art thou”)
    'chopin-24-preludes-op-28:14',                      // “Raindrop” Prelude, Op. 28 No. 15
    'chopin-etudes-op-10-selections:8',                 // “Revolutionary” Étude, Op. 10 No. 12
    'holst-jupiter:0',                                  // The Planets: Jupiter
    'chopin-24-preludes-op-28:3',                       // Prelude in E minor, Op. 28 No. 4
    'beethoven-piano-sonatas:1',                        // “Pathétique” Sonata (II. Adagio cantabile)
    'rachmaninoff-preludes-op-23:4',                    // Prelude in G minor, Op. 23 No. 5
    'dvorak-8-humoresques-op-101:0',                    // Humoresque No. 7, Op. 101
    'albeniz-suite-espanola-no-1-op-47:0',              // Asturias (Leyenda)
    'schubert-standchen-d-957:0',                       // Ständchen (Serenade)
    'chopin-waltzes-selected:2',                        // Waltz in C-sharp minor, Op. 64 No. 2
    'rachmaninoff-piano-concerto-no-2-theme:0',         // Piano Concerto No. 2: theme
    'tchaikovsky-piano-concerto-no-1-theme:0',          // Piano Concerto No. 1: theme
    'chopin-heroic-polonaise-op-53:0',                  // “Heroic” Polonaise, Op. 53

    // Tier 3 — Core piano & classical recital cornerstones (61–120)
    'ravel-pavane-pour-une-infante-defunte:0',          // Pavane pour une infante défunte
    'chopin-etudes-op-25-selections:6',                 // “Winter Wind” Étude, Op. 25 No. 11
    'schubert-erlkonig-d-328:0',                        // Erlkönig (arr. Liszt)
    'mussorgsky-pictures-at-an-exhibition:0',           // Pictures at an Exhibition: Promenade – Gnomus
    'debussy-preludes-livre-1-cd-125:7',                // La fille aux cheveux de lin
    'tchaikovsky-nutcracker-pas-de-deux:0',             // The Nutcracker: Pas de deux
    'chopin-three-nocturnes-op-9:0',                    // Nocturne in B-flat minor, Op. 9 No. 1
    'chopin-nocturnes-selected:0',                      // Nocturne in D-flat major, Op. 27 No. 2
    'haydn-surprise-symphony-andante:0',                // “Surprise” Symphony: Andante
    'mozart-variations-on-ah-vous-dirai-je-maman-k-265:0', // Twinkle Variations, K. 265
    'mendelssohn-spring-song-op-62-no-6:0',             // Spring Song, Op. 62 No. 6
    'handel-arrival-of-the-queen-of-sheba:0',           // Arrival of the Queen of Sheba
    'handel-ombra-mai-fu:0',                            // Ombra mai fu (Largo)
    'debussy-children-s-corner-cd-119:5',               // Golliwogg's Cakewalk
    'satie-gymnopedie-no-3:0',                          // Gymnopédie No. 3
    'brahms-intermezzo-in-a-op-118-no-2:0',             // Intermezzo in A major, Op. 118 No. 2
    'chopin-etudes-op-10-selections:2',                 // “Tristesse” Étude, Op. 10 No. 3
    'beethoven-sonata-17:2',                            // “Tempest” Sonata (III. Allegretto)
    'beethoven-sonata-23:2',                            // “Appassionata” Sonata (III. Allegro ma non troppo)
    'beethoven-piano-sonatas:0',                        // “Pathétique” Sonata (I. Grave – Allegro)
    'bach-brandenburg-concerto-no-5:0',                 // Brandenburg Concerto No. 5: I. Allegro
    'bach-inventions:0',                                // Invention No. 1 in C major, BWV 772
    'schubert-four-impromptus-d-899:2',                 // Impromptu in G-flat major, D. 899 No. 3
    'liszt-consolations-s-172:0',                       // Consolation No. 3
    'chopin-four-ballades:3',                           // Ballade No. 4 in F minor, Op. 52
    'chopin-scherzos-nos-13:1',                         // Scherzo No. 2 in B-flat minor, Op. 31
    'chopin-waltzes-selected:0',                        // Grande Valse brillante, Op. 18
    'chopin-military-polonaise-op-40-no-1:0',           // “Military” Polonaise, Op. 40 No. 1
    'debussy-preludes-livre-1-cd-125:9',                // La cathédrale engloutie
    'grieg-wedding-day-at-troldhaugen-op-65-no-6:0',    // Wedding Day at Troldhaugen
    'grieg-anitras-dance:0',                            // Anitra's Dance
    'macdowell-10-woodland-sketches-op-51:0',           // To a Wild Rose
    'clementi-sonatina-in-c-op-36-no-1:0',              // Sonatina in C major, Op. 36 No. 1 (I. Allegro)
    'scarlatti-sonata-k-141:0',                         // Sonata in D minor, K. 141 (“Toccata”)
    'bach-italian-concerto-bwv-971:0',                  // Italian Concerto, BWV 971 (I. Allegro)
    'liszt-paganini-etude-no-6:0',                      // Paganini Étude No. 6
    'liszt-sonata-in-b-minor:0',                        // Piano Sonata in B minor
    'beethoven-sonata-21:0',                            // “Waldstein” Sonata (I. Allegro con brio)
    'chopin-etudes-op-25-selections:7',                 // “Ocean” Étude, Op. 25 No. 12
    'chopin-etudes-op-10-selections:3',                 // “Torrent” Étude, Op. 10 No. 4
    'chopin-nocturnes-selected:1',                      // Nocturne in C minor, Op. 48 No. 1
    'chopin-barcarolle-op-60:0',                        // Barcarolle in F-sharp major, Op. 60
    'schubert-moment-musical-no-3-d-780:0',             // Moment musical No. 3 in F minor
    'brahms-waltzes-op-39:1',                           // Waltz in A-flat major, Op. 39 No. 15
    'brahms-hungarian-dance-no-1:0',                    // Hungarian Dance No. 1
    'schumann-widmung-op-25-no-1:0',                    // Widmung
    'debussy-reflets-dans-leau:0',                      // Reflets dans l'eau
    'satie-gymnopedie-no-2:0',                          // Gymnopédie No. 2
    'satie-gnossiennes-nos-13:2',                       // Gnossienne No. 3
    'mussorgsky-pictures-at-an-exhibition:7',           // The Great Gate of Kiev
    'liszt-annees-de-pelerinage-2:6',                   // Dante Sonata (Après une lecture du Dante)
    'liszt-annees-de-pelerinage-2:4',                   // Sonetto 104 del Petrarca
    'ravel-jeux-d-eau-m-30:0',                          // Jeux d'eau
    'scarlatti-sonata-k-380:0',                         // Sonata in E major, K. 380
    'bach-inventions:3',                                // Invention No. 4 in D minor, BWV 775
    'bach-inventions:7',                                // Invention No. 8 in F major, BWV 779
    'bach-inventions:12',                               // Invention No. 13 in A minor, BWV 784
    'scriabin-etude-op-2-no-1:0',                       // Étude in C-sharp minor, Op. 2 No. 1
    'bartok-romanian-folk-dances-sz-56:0',              // Romanian Folk Dances: Stick Dance
    'prokofiev-toccata-op-11:0',                        // Toccata in D minor, Op. 11
    'holst-i-vow-to-thee-my-country:0',                 // I Vow to Thee, My Country
    'haydn-emperor-hymn:0',                             // Emperor's Hymn
    'rameau-tambourin:0',                               // Tambourin
    'joplin-solace:0',                                  // Solace (A Mexican Serenade)
    'trad-greensleeves:0',                              // Greensleeves
    'trad-danny-boy:0',                                 // Danny Boy (Londonderry Air)
    'matos-rodriguez-la-cumparsita:0',                  // La Cumparsita
    'trad-kalinka:0',                                   // Kalinka
    'trad-funiculi-funicula:0',                         // Funiculì, Funiculà
    'morton-king-porter-stomp:0',                       // King Porter Stomp
    'smith-pinetops-boogie-woogie:0',                   // Pinetop's Boogie Woogie
    'trad-drunken-sailor:0',                            // Drunken Sailor
    'lewis-honky-tonk-train-blues:0',                   // Honky Tonk Train Blues
    'johnson-carolina-shout:0',                         // Carolina Shout
    'waller-honeysuckle-rose:0',                        // Honeysuckle Rose
    'williams-basin-street-blues:0',                    // Basin Street Blues
    'bowman-twelfth-street-rag:0',                      // Twelfth Street Rag
    'confrey-kitten-on-the-keys:0',                     // Kitten on the Keys
    'villoldo-el-choclo:0',                             // El Choclo
    'handy-beale-street-blues:0',                       // Beale Street Blues
    'joplin-magnetic-rag:0',                            // Magnetic Rag
    'joplin-the-easy-winners:0',                        // The Easy Winners
];

// 2025 English Wikipedia annual pageviews per composer (used to order deep-catalog works).
const COMPOSER_VIEWS = {
    mozart: 2420645,
    beethoven: 1679925,
    chopin: 1077682,
    bach: 1041768,
    tchaikovsky: 838364,
    vivaldi: 785000,
    wagner: 695000,
    verdi: 580000,
    liszt: 547170,
    rachmaninoff: 528117,
    gershwin: 495000,
    debussy: 474446,
    puccini: 455000,
    mahler: 440000,
    schubert: 430498,
    handel: 421277,
    paganini: 410000,
    'strauss-ii': 395000,
    ravel: 362282,
    haydn: 359347,
    satie: 351347,
    bizet: 345000,
    brahms: 340768,
    dvorak: 337830,
    mendelssohn: 330880,
    elgar: 315000,
    prokofiev: 300455,
    schumann: 297685,
    sousa: 278000,
    'rimsky-korsakov': 265000,
    'saint-saens': 242000,
    joplin: 258660,
    holst: 248427,
    offenbach: 238000,
    schoenberg: 230827,
    'clara-schumann': 224000,
    faure: 215000,
    grieg: 206734,
    bartok: 206002,
    janacek: 185000,
    borodin: 175000,
    purcell: 162000,
    mussorgsky: 151824,
    scriabin: 147199,
    pachelbel: 134986,
    'cpe-bach': 89122,
    scarlatti: 79105,
    rameau: 72073,
    abing: 75000,
    albeniz: 55412,
    mosolov: 62000,
    boulanger: 53637,
    clementi: 43935,
    couperin: 38181,
    chaminade: 30943,
    macdowell: 19737,
    gonzaga: 10881,
    morton: 185000,
    traditional: 140000,
    'pinetop-smith': 52000,
    'matos-rodriguez': 48000,
    'james-scott': 42000,
    botsford: 28000,
    waller: 245000,
    handy: 165000,
    'eubie-blake': 115000,
    'james-p-johnson': 98000,
    'meade-lux-lewis': 76000,
    'spencer-williams': 55000,
    confrey: 49000,
    'joseph-lamb': 44000,
    davenport: 41000,
    turpin: 36000,
    bowman: 32000,
    villoldo: 30000,
};

module.exports = { TOP_WORKS, COMPOSER_VIEWS };
