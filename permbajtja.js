/* Permbajtja e ditarit: theniet, pozat e joges, arabishtja dhe pyetjet. Ndryshoje lirisht. */
const QUOTES = [
'Nise me një gjë të vogël. Pjesa tjetër vjen pas saj.',
'Vërtet, pas vështirësisë vjen lehtësimi. (Kuran 94:6)',
'Sot nuk duhet të jetë perfekte, duhet të jetë e jotja.',
'Dhjetë minuta çdo ditë vlejnë më shumë se tri orë një herë.',
'Ajo që e bën në heshtje sot, shihet nesër.',
'Edhe kur ecën ngadalë, po shkon përpara.',
'Bëje për veten që do të zgjohet nesër.',
'Disiplina është një formë e kujdesit për veten.',
'Mos e prit motivimin. Fillo, dhe ai të gjen.',
'Një faqe, një gotë ujë, një lutje. Kështu ndërtohet një jetë.',
'Nëse dje nuk doli, sot është faqe e re.',
'Krahasoje veten vetëm me atë që ishe dje.',
'Gjëja më e rëndësishme e ditës meriton orën tënde më të mirë.',
'Pushimi është pjesë e punës.',
'Çdo tik i vogël është një premtim i mbajtur ndaj vetes.',
'Trupi mëson me përsëritje. Mendja gjithashtu.',
'Përfundo një gjë para se t’i hapësh tri të tjera.',
'Qetësia e mëngjesit të jep forcë për gjithë ditën.',
'Falënderoje veten për çka ke bërë deri tash.',
'Puna e vështirë bëhet më e lehtë kur ndahet në hapa.',
'Je më afër sesa ishe javën e kaluar.'
];
const YOGAQ = ['Trupi yt u zgjua. Tash jepi pesë minuta më shumë se dje.','Nuk ka pozë perfekte, ka vetëm frymëmarrje të qetë.','Aty ku shkon fryma, shkon edhe forca.','Mos e detyro trupin. Dëgjoje.','Tapeti është vendi i parë ku fiton sot.','Ngadalë është krejt në rregull.'];

/* Çdo figure: koka [x,y] dhe vijat e trupit. Dy korniza nderrohen me frymemarrjen. */
const POSES = {
'Frymëmarrje e qetë':{how:'Ulu me këmbë të kryqëzuara. Shpina drejt, supet lëshuar, duart mbi gjunjë.',
 a:{h:[120,42],t:'M120 74V122',r:['M108 72Q84 94 78 134','M132 72Q156 94 162 134'],l:['M116 130Q70 128 64 152Q90 164 132 158','M124 130Q170 128 176 152Q150 164 108 158']}},
'Macja dhe lopa':{how:'Në katër këmbë. Merr frymë dhe ule barkun, lëshoje frymën dhe rrumbullakoje shpinën.',
 a:{h:[50,70],t:'M80 92Q118 118 158 92',r:['M78 94L80 160'],l:['M160 94L164 158L206 160']}, b:{h:[50,120],t:'M80 98Q118 58 158 94',r:['M78 98L80 160'],l:['M160 94L164 158L206 160']}},
'Qeni me kokë poshtë':{how:'Duart e këmbët në dysheme, vithet lart. Gjunjët mund t’i lakosh pak.',
 a:{h:[94,142],k:[6,16],t:'M90 108L126 62',r:['M88 110L48 162'],l:['M130 58L160 108L176 160L190 162']}},
'Përshëndetja e diellit, ngadalë':{how:'Merr frymë dhe ngriji duart lart. Lëshoje frymën dhe përkulu përpara.',
 a:{h:[120,50],t:'M120 80V110',r:['M108 78Q92 42 112 12','M132 78Q148 42 128 12'],l:['M114 116L112 162','M126 116L128 162']}, b:{h:[84,136],k:[-4,16],t:'M128 78Q110 84 98 108',r:['M96 110L108 160'],l:['M130 80L126 162','M134 80L142 162']}},
'Luftëtari, të dyja anët':{how:'Hap këmbët gjerë, lakoje gjurin e përparmë, krahët drejt anash. Në gjysmë ndërroje anën.',
 a:{h:[120,38],t:'M120 70V106',r:['M108 70H52','M132 70H188'],l:['M116 112L78 118L76 162L62 163','M124 112L192 162']}},
'Pema, të dyja anët':{how:'Rri në një këmbë, vendose shputën te kofsha ose te pulpa. Në gjysmë ndërroje këmbën.',
 a:{h:[120,56],t:'M120 86V112',r:['M109 84Q72 52 118 12','M131 84Q168 52 122 12'],l:['M118 118V163','M124 118L162 130L126 142']}},
'Poza e fëmijës':{how:'Ulu mbi thembra, zgjati duart përpara dhe lëshoje ballin në tapet.',
 a:{h:[60,144],k:[2,-17],t:'M88 138Q124 108 156 132',r:['M84 146L24 162'],l:['M162 136L118 158L186 162']}},
'Pushim shtrirë':{how:'Shtrihu në shpinë, mbylli sytë dhe mos bëj asgjë. Edhe kjo është pjesë e jogës.',
 a:{h:[34,150],k:[-15,-6],t:'M64 152H112',r:['M66 160L108 164'],l:['M116 153L212 160']}}
};

/* shkronja, emri, tingulli, shembulli, leximi, kuptimi */
const LETTERS = [
['ا','Elif','a','أَسَد','esed','luan'],['ب','Ba','b','بَاب','bab','derë'],['ت','Ta','t','تُفَّاح','tuffah','mollë'],['ث','Tha','th, si te “thikë”','ثَلْج','thelxh','borë'],
['ج','Xhim','xh','جَمَل','xhemel','deve'],['ح','Ha','h e fortë, nga fyti','حُبّ','hubb','dashuri'],['خ','Kha','h e ashpër','خُبْز','khubz','bukë'],['د','Dal','d','دَرْس','ders','mësim'],
['ذ','Dhal','dh, si te “dhomë”','ذَهَب','dheheb','ar'],['ر','Ra','r','رَجُل','raxhul','burrë'],['ز','Zaj','z','زَهْرَة','zehra','lule'],['س','Sin','s','سَمَاء','sema','qiell'],
['ش','Shin','sh','شَمْس','shems','diell'],['ص','Sad','s e rëndë','صَبْر','sabr','durim'],['ض','Dad','d e rëndë','ضَوْء','dau','dritë'],['ط','Ta e rëndë','t e rëndë','طَالِب','talib','student'],
['ظ','Dha e rëndë','dh e rëndë','ظِلّ','dhill','hije'],['ع','Ajn','nga thellësia e fytit','عَيْن','ajn','sy'],['غ','Gajn','si r-ja franceze','غُرْفَة','gurfa','dhomë'],['ف','Fa','f','فَجْر','fexhr','agim'],
['ق','Kaf','k nga thellësia e fytit','قَمَر','kamer','hënë'],['ك','Kef','k','كِتَاب','kitab','libër'],['ل','Lam','l','لَيْل','lejl','natë'],['م','Mim','m','مَاء','ma','ujë'],
['ن','Nun','n','نُور','nur','dritë'],['ه','He','h e lehtë','هِلَال','hilal','hënë e re'],['و','Vav','u ose w','وَرْد','uerd','trëndafila'],['ي','Ja','j ose i','يَد','jed','dorë']
];
const PHRASES = [
['السَّلَامُ عَلَيْكُمْ','es-selamu alejkum','paqja qoftë mbi ju'],['شُكْرًا','shukran','faleminderit'],['صَبَاحُ الْخَيْر','sabahul-hajr','mirëmëngjes'],['مَسَاءُ الْخَيْر','mesaul-hajr','mirëmbrëma'],
['نَعَمْ','neam','po'],['لَا','la','jo'],['مَرْحَبًا','merhaba','përshëndetje'],['مَعَ السَّلَامَة','meas-selame','mirupafshim'],
['وَاحِد','uahid','një'],['اِثْنَان','ithnan','dy'],['ثَلَاثَة','thelathe','tre'],['أَرْبَعَة','erbea','katër']
];
const LESSONS = [
...Array.from({length:7},(_,i)=>({t:'Shkronjat '+(i*4+1)+'–'+(i*4+4),kind:'l',items:LETTERS.slice(i*4,i*4+4)})),
{t:'Përshëndetjet',kind:'p',items:PHRASES.slice(0,4)},{t:'Po, jo dhe lamtumira',kind:'p',items:PHRASES.slice(4,8)},{t:'Numrat 1–4',kind:'p',items:PHRASES.slice(8,12)}
];

/* fusha, pyetja, ndihma, ngjyra e pllakes */
const PROMPTS = [
['text','Si kaloi dita?','Tregoje sikur t’ia tregosh një shoqeje.','a'],
['wow','Diçka interesante','Çka pashë, dëgjova ose mësova që më ngeli në mendje?','b'],
['worth','Çka bëra që ia vlen','Edhe nëse ishte e vogël.','c'],
['proud','Me çka krenohem','Kur e ndjeva veten mirë me veten time?','d'],
['sad','Çka më mërziti, dhe pse','Shkruaje këtu që të mos e mbash me vete.','e'],
['good','Për çka falënderoj','Tri gjëra mjaftojnë.','c'],
['next','Çka do bëj ndryshe nesër','Vetëm një gjë.','a']
];
