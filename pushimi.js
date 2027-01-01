/* Gjera te lehta per ditet e pushimit: [id, titulli, si behet]. Id-te nuk ndryshohen, se me to ruhen tikat. */
const PUSHIM = [
['Për trupin',[
['ngroht','Ngrohe barkun','Shishe me ujë të ngrohtë, e mbështjellë me peshqir, 15 minuta.'],
['caj','Çaj i ngrohtë','Kamomil ose xhenxhefil. Ulu derisa ta pish krejt.'],
['ec','Ec ngadalë','Pesëmbëdhjetë minuta jashtë, pa nxitim. Shpesh i lehtëson dhimbjet.'],
['hekur','Ha diçka me hekur','Spinaq, thjerrëza ose mish, me pak limon përmbi.'],
['dush','Dush i ngrohtë','Lëre ujin te mesi dhe shpatullat disa minuta.'],
['gjumi','Bjer gjysmë ore më herët','Telefoni larg shtratit, drita e ulët.'],
['uji2','Dy gota ujë më shumë','Mbaje shishen afër gjithë ditën.']]],
['Për zemrën',[
['dhikr','Dhikër','33 herë Subhanallah, 33 Elhamdulilah, 34 Allahu ekber.'],
['dua','Dua me fjalët e tua','Thuaj çka ke në zemër, ngadalë, në gjuhën tënde.'],
['degjo','Dëgjo Kuran','Dhjetë minuta, me sy mbyllur.'],
['salavat','Salavate','Sa të duash, edhe duke ecur ose duke gatuar.'],
['falje','Istigfar','100 herë Estagfirullah, pa u ngutur.'],
['histori','Një histori pejgamberi','Lexoje ose dëgjoje, dhe shkruaj çka të mbeti.'],
['sadaka','Një sadaka e vogël','Para, ushqim ose një ndihmë që s’e di askush.']]],
['Për qetësi',[
['film','Film me batanije','Atë që e ke lënë për “një ditë”.'],
['thirr','Thirre dikë që e do','Jo mesazh, zë. Dhjetë minuta mjaftojnë.'],
['lexo2','Dhjetë faqe libër','Në shtrat ose te dritarja.'],
['maske','Maskë për fytyrë','Dhe këngë që të qetësojnë derisa të thahet.'],
['vizato','Vizato ose ngjyros','S’ka nevojë të dalë mirë.'],
['foto2','Pastro fotot në telefon','Fshiji njëzet, ruaj një që të bën të qeshësh.'],
['leter','Shkruaj një letër për veten','Çka do të doje të dëgjoje sot?']]]
];
/* joga e bute per keto dite */
const JOGABUT = [{t:'Frymëmarrje e qetë',m:4},{t:'Macja dhe lopa',m:4},{t:'Poza e fëmijës',m:4},{t:'Pushim shtrirë',m:6}];
