import re,json,shutil,os,html
B='/home/user/ant/base/';S='/home/user/ant/site/'
P=['index','home','origins','huatulco','gallery','reviews','contact','faq']
def path(l,p): return ('es/' if l=='es' else '')+('index.html' if p=='index' else p+'/index.html')
D={(l,p):open(B+path(l,p)).read() for l in('en','es') for p in P}
def sub(l,p,a,b,n=1):
    t=D[l,p]; c=t.count(a)
    assert c>=1 and (n is None or c==n),(l,p,a[:70],c)
    D[l,p]=t.replace(a,b)
def rx(l,p,a,b,n=1):
    t,c=re.subn(a,b if callable(b) else (lambda m:b),D[l,p],flags=re.S); assert c==n or n is None,(l,p,a[:70],c); D[l,p]=t
BOOK='https://www.explorehuatulco.com/Escapia/Details/2104-274364'
VRBO='https://www.vrbo.com/4989862'
# ---------- titles and descriptions
M={'en':{
'index':('The Antidote | 4-suite villa in Tangolunda, Huatulco','A private four-suite villa for up to 8 guests in Tangolunda, Huatulco, Mexico, with a salt pool, sauna and cold plunge. 200 m from Playa Pescadores.'),
'home':('The villa: 4 suites, salt pool and sauna | The Antidote Huatulco','Four ensuite bedrooms for up to 8 guests, a private salt pool, sauna, cold plunge and Peloton room in Tangolunda, Huatulco. See what is included.'),
'origins':('Origins: who designed The Antidote | Huatulco, Mexico','Designed by architect Jorge Herrera with interior architects Marisol Flores and Andrea Manzano, built by PROH Constructora and completed in October 2025.'),
'huatulco':('Huatulco guide: restaurants, surf and wellness | The Antidote','Where to eat, surf, dive and book a massage near Tangolunda, Huatulco, from the family behind The Antidote villa.'),
'gallery':('Photos of the villa | The Antidote Huatulco','Photos of the pool, terraces, kitchen, four suites, bathrooms and sauna at The Antidote in Tangolunda, Huatulco.'),
'reviews':('Guest reviews and press | The Antidote Huatulco','What guests from Singapore, New York, Vancouver, Dallas and Boise said about staying at The Antidote in Huatulco, plus the Luxuo feature.'),
'contact':('Contact and availability | The Antidote Huatulco','Ask about dates, rates, a private chef or airport transfers by WhatsApp, email or phone. My Huatulco Vacations replies within 24 hours.'),
'faq':('FAQs: booking, cancellation, ages, airport | The Antidote','Check-in times, cancellation terms, minimum age, pets, airport transfers and private chef at The Antidote villa in Huatulco.')},
'es':{
'index':('The Antidote | Villa de 4 suites en Tangolunda, Huatulco','Villa privada de cuatro suites para hasta 8 huéspedes en Tangolunda, Huatulco, con piscina de agua salada, sauna y tina fría. A 200 m de Playa Pescadores.'),
'home':('La villa: 4 suites, piscina y sauna | The Antidote Huatulco','Cuatro habitaciones con baño privado para hasta 8 huéspedes, piscina de agua salada, sauna, tina fría y gimnasio con Peloton en Tangolunda, Huatulco.'),
'origins':('Orígenes: quién diseñó The Antidote | Huatulco, México','Diseño del arquitecto Jorge Herrera y las interioristas Marisol Flores y Andrea Manzano. Construida por PROH Constructora y terminada en octubre de 2025.'),
'huatulco':('Guía de Huatulco: restaurantes, surf y bienestar | The Antidote','Dónde comer, surfear, bucear y reservar un masaje cerca de Tangolunda, Huatulco, según la familia de The Antidote.'),
'gallery':('Fotos de la villa | The Antidote Huatulco','Fotos de la piscina, las terrazas, la cocina, las cuatro suites, los baños y el sauna de The Antidote en Tangolunda, Huatulco.'),
'reviews':('Reseñas y prensa | The Antidote Huatulco','Lo que dicen huéspedes de Singapur, Nueva York, Vancouver, Dallas y Boise sobre su estancia en The Antidote, y el artículo de Luxuo.'),
'contact':('Contacto y disponibilidad | The Antidote Huatulco','Pregunta por fechas, tarifas, chef privado o traslados por WhatsApp, correo o teléfono. My Huatulco Vacations responde en menos de 24 horas.'),
'faq':('Preguntas frecuentes: reservas, cancelación y edades | The Antidote','Horarios de llegada, cancelación, edad mínima, mascotas, traslados y chef privado en The Antidote, Huatulco.')}}
for (l,p) in D:
    t,d=M[l][p]; e=html.escape
    rx(l,p,r'<title>.*?</title>',f'<title>{e(t)}</title>')
    for a in ('name="description"','property="og:description"'): rx(l,p,r'<meta '+a+r' content="[^"]*">',f'<meta {a} content="{e(d)}">')
    rx(l,p,r'<meta property="og:title" content="[^"]*">',f'<meta property="og:title" content="{e(t)}">')
    D[l,p]=re.sub(r'(site\.css|landing\.css|site\.js|landing\.js|wa\.css)\?v=\d+',r'\1?v=20',D[l,p])
# ---------- shared header, menu, buttons
for l in('en','es'):
    ca={'en':'Check availability','es':'Ver disponibilidad'}[l]; villa={'en':'The Villa','es':'La villa'}[l]
    for p in P[1:]:
        D[l,p],c=re.subn(r'(<a class="btn-book"[^>]*>)[^<]*</a>',lambda m:m[1]+ca+'</a>',D[l,p]); assert c==2,(l,p,c)
        h='/es/home/' if l=='es' else '/home/'
        D[l,p],c=re.subn(r'(<li><a href="'+h+r'"(?: aria-current="page")?>)(?:Home|Inicio)</a>',lambda m:m[1]+villa+'</a>',D[l,p]); assert c==2,(l,p,c)
        if l=='es': D[l,p]=D[l,p].replace('aria-label="Previous"','aria-label="Anterior"').replace('aria-label="Next"','aria-label="Siguiente"').replace('aria-label="Photos"','aria-label="Fotos"').replace('aria-label="Close"','aria-label="Cerrar"')
# ---------- photos: real descriptions
A={'12e4be47d6':('Breakfast bar between the kitchen and the terrace','Barra entre la cocina y la terraza'),
'487a39da06':('Ensuite bathroom with a lit mirror and wood vanity','Baño privado con espejo iluminado y mueble de madera'),
'd5b210794f':('Concrete basin with organic bath products','Lavabo de concreto con productos de baño orgánicos'),
'1cc1d2e851':('The villa at dusk, surrounded by trees','La villa al atardecer, rodeada de árboles'),
'3dd8693a55':('Kitchen with a gas range and garden door','Cocina con estufa de gas y puerta al jardín'),
'f8cccab170':('Open-air living room beside the pool','Sala abierta junto a la piscina'),
'5103122e7e':('Outdoor shower with a lattice wall and cactus','Ducha exterior con celosía y cactus'),
'3f080ba57e':('Terrace loungers next to the salt pool','Camastros de la terraza junto a la piscina de agua salada'),
'7633d45698':('King suite with doors to the terrace','Suite king con salida a la terraza'),
'fc8d63dfda':('Queen suite with a built-in daybed and garden doors','Suite queen con diván cama integrado y salida al jardín'),
'4199cb9783':('Second king suite with a woven bench at the foot of the bed','Segunda suite king con banca tejida al pie de la cama'),
'5593f5f67a':('Primary suite with a king bed and balcony doors','Suite principal con cama king y puertas al balcón'),
'99737fa01b':('Living room corner with a woven pendant lamp','Rincón de la sala con lámpara tejida'),
'91d827a1f0':('Outdoor dining table set for breakfast, beside the grill','Mesa exterior puesta para el desayuno, junto al asador'),
'03948619f0':('Primary suite looking out to the trees and the bay','Suite principal con vista a los árboles y la bahía'),
'e4402a8375':('Living room sofa under a large framed artwork','Sofá de la sala bajo una obra enmarcada'),
'a82a35b83b':('Wood desk with carved discs in a king suite','Escritorio de madera con discos tallados en una suite king'),
'6d6d9b9301':('Morning mist over the forest and hills','Neblina matutina sobre la selva y los cerros'),
'87fb2c50a9b':('Armchair by the primary suite windows','Sillón junto a los ventanales de la suite principal'),
'2372d3d1e5':('The two-storey villa lit at dusk, with the pool in front','La villa de dos pisos iluminada al atardecer, con la piscina al frente'),
'bcd71b9a13':('Aerial view of the breakwater and beaches near the villa','Vista aérea del rompeolas y las playas cercanas a la villa'),
'25c7940128':('Woman in white on the villa stairs beside tropical plants','Mujer vestida de blanco en la escalera de la villa, junto a plantas tropicales'),
'0335d7aec9':('Terrace with a gas grill and dining table','Terraza con asador de gas y comedor'),
'88fe9cc7a3':('Two loungers on the upper terrace','Dos camastros en la terraza superior'),
'afbe49910e':('Kitchen island with two stools','Isla de cocina con dos bancos'),
'd98bca4f8c':('Living room open to the garden at dusk','Sala abierta al jardín al atardecer'),
'1f7449c832':('Surfer riding inside a green wave near a rocky point','Surfista dentro de una ola verde junto a una punta rocosa'),
'5a4324f8c8':('Plates of tostadas seen from above','Platos de tostadas vistos desde arriba'),
'f4e4b6cb10':('Margarita with a lime slice by the water','Margarita con una rodaja de limón junto al agua'),
'007158f6ad':('Mole with sesame seeds, chiles and almonds','Mole con ajonjolí, chiles y almendras'),
'e3c0c8d890':('French toast with papaya, strawberries and nuts','Pan francés con papaya, fresas y nueces'),
'0b369bacb7':('Palm-roofed beach restaurant at La Bocana','Restaurante de palapa en la playa La Bocana'),
'ded0fa0e14':('Leg massage under striped towels','Masaje de piernas con toallas de rayas'),
'499036d6f1':('Woman holding a Pilates pose on a mat','Mujer en una postura de pilates sobre un tapete'),
'aec350c3ea':('Sunset seen from inside a breaking wave','Atardecer visto desde dentro de una ola'),
'bdeb7fe5b9':('Mountain ridges under a blue sky','Crestas de montañas bajo un cielo azul'),
'451d710b78':('Street entrance with a stone wall and planted beds','Entrada desde la calle con muro de piedra y jardineras'),
'483c9ef000':('The villa at dusk, surrounded by trees','La villa al atardecer, rodeada de árboles'),
'f2274b96a7':('Living room open to the garden at dusk','Sala abierta al jardín al atardecer'),
'975f69b480':('Living room with leather armchairs','Sala con sillones de piel'),
'4cfa5f3dac':('Outdoor dining table beside the pool','Comedor exterior junto a la piscina'),
'907d305ddb':('Outdoor dining table at night with the pool behind','Comedor exterior de noche con la piscina al fondo'),
'7e69ebb783':('Terrace table set for breakfast','Mesa de la terraza puesta para el desayuno'),
'43c0589a86':('Terrace with a gas grill and dining table','Terraza con asador de gas y comedor'),
'35bb2deb10':('Covered terrace with an outdoor kitchen','Terraza techada con cocina exterior'),
'35454dd7ff':('Two loungers on the upper terrace','Dos camastros en la terraza superior'),
'cac3991561':('Kitchen with wood cabinets and steel fridge','Cocina con gabinetes de madera y refrigerador de acero'),
'3064a2927e':('Kitchen island with two stools','Isla de cocina con dos bancos'),
'9bc6d28d0d':('Fitness room with a Peloton bike and desk','Gimnasio con bicicleta Peloton y escritorio'),
'60282dd26f':('Primary suite with a king bed and balcony doors','Suite principal con cama king y puertas al balcón'),
'3375bae8edb':('Armchair by the primary suite windows','Sillón junto a los ventanales de la suite principal'),
'ba1aa034b8':('Primary bathroom with a double vanity','Baño principal con lavabo doble'),
'8ac50dfc54':('Freestanding bathtub in the primary bathroom','Bañera independiente en el baño principal'),
'f42791ebf2':('King suite with doors to the terrace','Suite king con salida a la terraza'),
'abdcceb5c1':('Ensuite bathroom with a walk-in shower','Baño privado con ducha a ras de suelo'),
'cd1258dd8f':('Wood desk with carved discs in a king suite','Escritorio de madera con discos tallados en una suite king'),
'76ce2c4b47':('Queen suite daybed facing the garden','Diván cama de la suite queen con vista al jardín'),
'7a159efbee':('Rain shower with organic bath products','Ducha tipo lluvia con productos de baño orgánicos'),
'82f8c58180':('Second king suite with a woven bench','Segunda suite king con banca tejida'),
'11cd820b5f':('Ensuite bathroom with a black rain shower','Baño privado con ducha negra tipo lluvia'),
'3564f60bd7':('Covered walkway through the wellness garden','Pasillo techado junto al jardín de bienestar'),
'9d33e93757':('Outdoor shower with a lattice wall and cactus','Ducha exterior con celosía y cactus'),
'd3b2a4080e':('Wellness garden with the sauna door and cold plunge','Jardín de bienestar con la puerta del sauna y la tina fría'),
'ed78a1d74e':('Wood sauna with blue lighting','Sauna de madera con luz azul'),
'28dd549069':('Roof terrace with a parasol and bay view','Terraza en la azotea con sombrilla y vista a la bahía'),
'd0e07761a7':('Terrace table set for breakfast','Mesa de la terraza puesta para el desayuno'),
'7bff6b0546':('Pool edge with an outdoor shower and trees','Borde de la piscina con ducha exterior y árboles'),
'c824fbd693':('The villa from above, with the bay and beach behind','La villa desde arriba, con la bahía y la playa al fondo'),
'69d7dcaced':('Primary bathroom with a freestanding bathtub and shower','Baño principal con bañera independiente y ducha')}
miss=set()
for (l,p) in D:
    def f(m):
        tag=m[0]; i=re.search(r'src="/assets/img/(\w+)-\d+\.webp"',tag)
        if not i: return tag
        if i[1] in A: return re.sub(r' alt="[^"]*"',' alt="'+A[i[1]][l=='es']+'"',tag)
        if 'alt=""' in tag: miss.add(i[1])
        return tag
    D[l,p]=re.sub(r'<img[^>]*>',f,D[l,p])
print('no alt text for',miss)
# ---------- HOME
T={'en':dict(lead='A private four-suite villa for up to 8 guests in Tangolunda, Huatulco.<br>Playa Pescadores, a calm swimming cove, is 200 m away, two to three minutes on foot.',
 qd='Queen daybed instead of a standard mattress, ensuite shower, opens to the garden.',
 am='Amenities and services',
 gt='Getting to the villa',
 rh='What guests say', rl='Read all reviews', rv='10/10 from 3 reviews on VRBO (checked December 2026)',
 q=[('From the moment we arrived until our departure, the staff was attentive and accommodating. We will be back.','Bella, Vancouver, December 2025'),('Our days were perfectly balanced: strolling the beach, practicing yoga on the deck, a quick Peloton ride, and capping off the afternoon with a revitalizing sauna and cold plunge session before dinner.','Valerie &amp; Blair, Boise, November 2025'),('The villa’s elegant indoor-outdoor living and relaxing atmosphere elevated our stay well beyond our expectations.','Marieke, Manhattan, December 2025')],
 room='Enter your dates to see the total for the whole villa. Guests must be 12 or older, and payments are non-refundable. <a href="/faq/">Fees, date changes and nearby construction</a> are in the FAQ.', tr='', ca='Check availability', ask='Ask a question', c='/contact/', r='/reviews/'),
'es':dict(lead='Villa privada de cuatro suites para hasta 8 huéspedes en Tangolunda, Huatulco.<br>Playa Pescadores, una caleta tranquila para nadar, está a 200 m, a dos o tres minutos a pie.',
 qd='Diván cama (daybed) queen en lugar de colchón estándar, baño privado con ducha, salida al jardín.',
 am='Amenidades y servicios',
 gt='Cómo llegar a la villa',
 rh='Lo que dicen los huéspedes', rl='Leer todas las reseñas', rv='10/10 en VRBO, con 3 reseñas (consultado en diciembre de 2026)',
 q=[('Desde que llegamos hasta que nos fuimos, el personal fue atento y servicial. Volveremos.','Bella, Vancouver, diciembre de 2025'),('Nuestros días tuvieron el equilibrio perfecto: caminar por la playa, hacer yoga en la terraza, una rápida sesión de Peloton y cerrar la tarde con sauna y tina de agua fría antes de cenar.','Valerie y Blair, Boise, noviembre de 2025'),('La elegante integración entre interior y exterior y el ambiente relajado de la villa hicieron que nuestra estancia superara con creces nuestras expectativas.','Marieke, Manhattan, diciembre de 2025')],
 room='Indica tus fechas para ver el total por la villa completa. Los huéspedes deben tener 12 años o más y los pagos no son reembolsables. <a href="/es/faq/">Los cargos, los cambios de fecha y las obras cercanas</a> están en las preguntas frecuentes.', tr='<span>Reseñas traducidas del inglés.</span>', ca='Ver disponibilidad', ask='Hacer una pregunta', c='/es/contact/', r='/es/reviews/')}
def btns(l): t=T[l]; return f'<div class="bk-row"><a class="bk-btn solid" href="{BOOK}" target="_blank" rel="noopener">{t["ca"]}</a><a class="bk-btn" href="{t["c"]}">{t["ask"]}</a></div>'
for l in T:
    t=T[l]
    rx(l,'home',r'(<h1 class="h-serif">[^<]*</h1>\s*<p class="lead">).*?</p>',lambda m:m[1]+t['lead']+'</p>')
    rx(l,'home',r'\s*<a class="btn-more".*?</a>','',4)
    rx(l,'home',r'(<h3>(?:Queen Suite)</h3>\s*<p class="room-d">)[^<]*',lambda m:m[1]+t['qd'])
    rx(l,'home',r'(<button class="sl-btn next".*?</button>\s*</div>)(\s*</section>)',lambda m:m[1]+f'\n  <div class="rooms-cta"><p>{t["room"]}</p>{btns(l)}</div>'+m[2])
    # quotes sit right under the rooms and their booking buttons
    qs=''.join(f'<figure><blockquote>“{q}”</blockquote><figcaption>{w}</figcaption></figure>' for q,w in t['q'])
    rx(l,'home',r'<section class="film">',f'<section class="quotes">\n  <h2 class="h-serif center">{t["rh"]}</h2>\n  <div class="q-row">{qs}</div>\n  <p class="q-more"><span>{t["rv"]}</span>{t["tr"]}<a href="{t["r"]}">{t["rl"]}</a></p>\n</section>\n\n<section class="film">')
    rx(l,'home',r'(<section class="wellness">\s*<h2 class="h-serif center">)[^<]*',lambda m:m[1]+t['am'])
    rx(l,'home',r'(<section class="getting">\s*<h2 class="h-serif">)[^<]*',lambda m:m[1]+t['gt'])
    D[l,'home']=D[l,'home'].replace('<li>- ','<li>')
    # the video sources are set by site.js when the section comes near; these two files do not exist
    rx(l,'home',r'\s*<source src="/assets/video/villa-(?:480|1080)\.mp4"[^>]*>','',2)
    rx(l,'home',r'<video autoplay muted loop playsinline preload="metadata" poster="/assets/video/villa-poster.webp">','<video muted loop playsinline preload="none" poster="/assets/video/villa-poster.webp">')
    rx(l,'home',r'(<section class="film">\s*<a [^>]*aria-label=")[^"]*',lambda m:m[1]+t['ca'])
    rx(l,'home',r'"petsAllowed": false',f'"petsAllowed": false, "checkinTime": "15:00", "checkoutTime": "11:00"')
    D[l,'home']=D[l,'home'].replace('sizes="(max-width:1023px) 60vw, 35vw"','sizes="(max-width:767px) 120vw, (max-width:1023px) 60vw, 48vw"')
sub('en','home','200M To the beach','200 m to the beach'); sub('es','home','200M A la playa','A 200 m de la playa')
sub('es','home','8 Huespedes','8 huéspedes'); sub('es','home','La villa Antidote se ubica','The Antidote se ubica')
sub('en','home','(advanced booking recommended)','(advance booking recommended)'); sub('en','home','Parasol, beach tent, &amp; YETI coolers','Parasol, beach tent &amp; YETI coolers')
sub('en','home','authorised','authorized')
sub('es','home','con Asador','con asador')
for a,b in(('King Suite','Suite king'),('Queen Suite','Suite queen'),('Primary Suite','Suite principal')):
    D['es','home']=D['es','home'].replace(f'<h3>{a}</h3>',f'<h3>{b}</h3>'); D['es','index']=D['es','index'].replace(f'ln-room">{a}<',f'ln-room">{b}<')
# ---------- SPLASH
sub('en','index','<p class="ln-place">Huatulco · Oaxaca · Mexico</p>','<p class="ln-place">Private 4-suite villa · Huatulco, Mexico</p>')
sub('es','index','<p class="ln-place">Huatulco · Oaxaca · México</p>','<p class="ln-place">Villa privada de 4 suites · Huatulco, México</p>')
sub('en','index','<p>An oceanfront villa designed as a private sanctuary. Rest, restore, and enjoy our wellness amenities, with the ocean just feet away.</p>','<p>Four suites, a private salt pool, a sauna and a cold plunge. Playa Pescadores, a calm swimming cove, is two to three minutes on foot.</p>')
rx('es','index',r'<p>Una villa frente al mar, pensada como.*?</p>','<p>Cuatro suites, piscina privada de agua salada, sauna y tina fría. Playa Pescadores, una caleta tranquila para nadar, está a dos o tres minutos a pie.</p>')
sub('en','index','5 bathrooms<br>','4 ensuite bathrooms and a powder room<br>'); sub('es','index','5 baños<br>','4 baños privados y un medio baño<br>')
rx('en','index',r'Queen bed, ensuite shower, direct access to the terrace\.',T['en']['qd']); rx('es','index',r'Cama queen size, baño privado con ducha, acceso directo a la terraza\.',T['es']['qd'])
sub('en','index','(advanced booking recommended)','(advance booking recommended)'); sub('en','index','Parasol, beach tent, &amp; YETI','Parasol, beach tent &amp; YETI'); sub('es','index','con Asador','con asador')
sub('es','index','>Acerca</button>','>La villa</button>'); sub('es','index','aria-label="Acerca"','aria-label="La villa"')
sub('en','index','Reservations are handled by My Huatulco Vacations. We respond within 24 hours.','“Check availability” opens the booking page of My Huatulco Vacations, who manage the villa. They reply to messages within 24 hours.')
sub('es','index','Las reservas las gestiona My Huatulco Vacations. Respondemos en menos de 24 horas.','“Ver disponibilidad” abre la página de reservas de My Huatulco Vacations, que administra la villa. Responden los mensajes en menos de 24 horas.')
for l in T: D[l,'index']=D[l,'index'].replace('%20%E2%80%94%20','%2C%20')
# ---------- ORIGINS
sub('en','origins','A private plunge pool on the terrace.','A private salt pool on the terrace.')
sub('en','origins','<h2 class="h-serif h-lg">The Result</h2>','<h2 class="h-serif h-lg">The finished villa</h2>'); sub('es','origins','El Resultado','La villa terminada')
sub('en','origins','<h2 class="h-serif h-lg">The Antidote Story</h2>','<h2 class="h-serif h-lg">How it began</h2>'); sub('es','origins','The Antidote Story','Cómo empezó')
sub('en','origins','Architecture &amp; Design','Architecture and design'); sub('es','origins','Architectura &amp; Diseño','Arquitectura y diseño')
sub('en','origins','They partnered with architect','They worked with architect')
sub('en','origins','was quite literally ‘the antidote’… and the vision began.','was, for them, ‘the antidote’.')
sub('en','origins','Translating that spirit from the sea to shore.','The villa brings that from the sea to the shore.')
# ---------- HUATULCO
H=[('en','A UNESCO-protected coastline, 36 beaches, and a town that runs on warmth and mezcal. Huatulco remains one of Mexico\'s best-kept secrets, and The Antidote puts you right at its heart.','Nine bays, 36 beaches and a UNESCO Biosphere Reserve on the coast of Oaxaca. These are the places we send our guests, with walking and driving times from the villa where we have them.'),
('es','Una costa protegida por la UNESCO, 36 playas y un pueblo que vive de la calidez y el mezcal. Huatulco sigue siendo uno de los secretos mejor guardados de México, y The Antidote te deja justo en el corazón de todo.','Nueve bahías, 36 playas y una Reserva de la Biosfera de la UNESCO en la costa de Oaxaca. Estos son los lugares que recomendamos a nuestros huéspedes, con tiempos a pie o en auto desde la villa cuando los tenemos.'),
('en','Barra de la Cruz is 30 minutes south.','Barra de la Cruz is 30 minutes away.'),('es','Barra de la Cruz está a 30 minutos al sur.','Barra de la Cruz está a 30 minutos.'),
('en','A traditional temazcal in town. Transformative.','A traditional steam-lodge ceremony, in town.'),('es','Un temazcal tradicional en el pueblo. Una experiencia transformadora.','Un temazcal tradicional en el pueblo.'),
('en','There’s always something worth trying here.','On and in the water.'),('es','Aquí siempre hay algo que vale la pena probar.','En el agua y sobre ella.'),
('es','<h2 class="h-serif">Dining</h2>','<h2 class="h-serif">Dónde comer</h2>'),('es','Porque Huatulco?','Por qué Huatulco'),
('en','The Sierra Madre mountains tumble directly into nine pristine bays here. There are no high-rise towers, no concrete canyons. Local','The Sierra Madre comes down to nine bays here. There are no high-rise towers. Local'),
('es','No hay rascacielos ni muros de concreto. La','No hay rascacielos. La'),
('en',' status, the gold standard for sustainable tourism. It was designed from the start with sustainability as the blueprint, not as an afterthought.',' status for sustainable tourism.'),
('es',', el máximo referente en turismo sostenible. Fue planeado desde el principio con la sostenibilidad como base, no como una idea de último momento.',' en turismo sostenible.'),
('en','this mattered. Huatulco felt like a secret worth keeping.','this mattered.'),('es','esto importaba. Huatulco se sentía como un secreto que valía la pena guardar.','esto importaba.')]
for l,a,b in H: sub(l,'huatulco',a,b)
t=D['es','huatulco']; assert t.count('<h2 class="h-serif">Actividades</h2>')==2; i=t.rfind('<h2 class="h-serif">Actividades</h2>'); D['es','huatulco']=t[:i]+t[i:].replace('Actividades','Bienestar',1)
for l in T:
    D[l,'huatulco']=D[l,'huatulco'].replace('(max-width:1023px) 50vw, 17vw','(max-width:1023px) 50vw, 25vw')
# ---------- REVIEWS
sub('en','reviews','>REVIEWS</h1>','>Reviews</h1>'); sub('es','reviews','>RESEÑAS</h1>','>Reseñas</h1>')
for l in T:
    rx(l,'reviews',r'\s*<a class="rv-cta[^>]*>.*?</a>','')
    rx(l,'reviews',r'(<h1 class="h-serif rv-h1">[^<]*</h1>)',lambda m:m[1]+f'\n  <p class="rv-score"><a href="{VRBO}" target="_blank" rel="noopener">{T[l]["rv"]}</a></p>')
    D[l,'reviews'],c=re.subn(r'<h2 class="h-serif">"([^"<]*)"</h2>',r'<h2 class="h-serif">“\1”</h2>',D[l,'reviews']); print('quotes',l,c)
sub('en','reviews','-Sara, Dallas','Sara, Dallas'); sub('en','reviews','Valerie &amp; Blair Boise, ID','Valerie &amp; Blair, Boise, ID')
sub('en','reviews','<p>"The Antidote is a masterpiece','<p>The Antidote is a masterpiece'); sub('en','reviews','you won’t want to leave."</p>','you won’t want to leave.</p>')
for l,a in(('en','<span class="eyebrow">Press</span>'),('es','<span class="eyebrow">Prensa</span>')): sub(l,'reviews',a,'')
# ---------- CONTACT
for l,x in {'en':dict(h='Contact us',p='Ask about dates, rates, staff, a private chef or your arrival. My Huatulco Vacations manages the villa and replies within 24 hours.',h2='Reach the My Huatulco Vacations team',sch='<p>Hours</p>',hrs='<li>Monday to Saturday, 9:00 AM to 6:00 PM</li>',ph='Phone, WhatsApp or SMS<br>US/CA:',sub='Add your dates or pick a starter. WhatsApp opens with the message written, and nothing is sent until you press send there.',a='Arrival',d='Departure',g='Guests',fl='My dates are flexible',em='Send by email instead',next='What happens next: My Huatulco Vacations replies within 24 hours with availability and the total for your dates.'),
 'es':dict(h='Contáctanos',p='Pregunta por fechas, tarifas, personal, chef privado o tu llegada. My Huatulco Vacations administra la villa y responde en menos de 24 horas.',h2='Contacta al equipo de My Huatulco Vacations',sch='<p>Horario</p>',hrs='<li>Lunes a sábado, de 9:00 a. m. a 6:00 p. m.</li>',ph='Teléfono, WhatsApp o SMS<br>EE. UU./Canadá:',sub='Agrega tus fechas o elige un mensaje. WhatsApp se abre con el texto escrito y no se envía nada hasta que lo mandes desde ahí.',a='Llegada',d='Salida',g='Huéspedes',fl='Mis fechas son flexibles',em='Enviar por correo',next='Qué sigue: My Huatulco Vacations responde en menos de 24 horas con disponibilidad y el total para tus fechas.')}.items():
    rx(l,'contact',r'<h1 class="h-serif">[^<]*</h1>\s*<p>.*?</p>',f'<h1 class="h-serif">{x["h"]}</h1>\n    <p>{x["p"]}</p>')
    rx(l,'contact',r'(<a class="btn-light"[^>]*>)[^<]*',lambda m:m[1]+T[l]['ca'])
    rx(l,'contact',r'(<div class="c-card">\s*<h2 class="h-serif">)[^<]*',lambda m:m[1]+x['h2'])
    rx(l,'contact',r'(?:Phone / WhatsApp or SMS :|Teléfono / WhatsApp o SMS :)<br>USA/CA:',x['ph'])
    rx(l,'contact',r'<p>(?:Schedule|Horarios):</p>\s*(<ul class="num">).*?</ul>',lambda m:x['sch']+m[1]+x['hrs']+'</ul>')
    rx(l,'contact',r'<p class="wa-sub">[^<]*</p>',f'''<p class="wa-sub">{x["sub"]}</p>
      <div class="wa-dates">
        <label>{x["a"]}<input type="date" id="wa-in"></label>
        <label>{x["d"]}<input type="date" id="wa-out"></label>
        <label>{x["g"]}<select id="wa-guests">{"".join(f"<option{' selected' if n==2 else ''}>{n}</option>" for n in range(1,9))}</select></label>
      </div>
      <label class="wa-flex"><input type="checkbox" id="wa-flex"> {x["fl"]}</label>''')
    rx(l,'contact',r'(<button class="wa-send" type="submit">.*?</button>)',lambda m:f'<div class="wa-actions">{m[1]}<button class="wa-mail" type="button">{x["em"]}</button></div>\n      <p class="wa-next">{x["next"]}</p>')
    rx(l,'contact',r'<script id="wa-js">.*?</script>\s*','')
    D[l,'contact']=D[l,'contact'].replace("We're looking at …",'').replace(' Estamos viendo …','').replace('Private chef & groceries','Private chef &amp; groceries').replace('Arrival & transfers','Arrival &amp; transfers')
# ---------- FAQ (page, search data and splash panel share one list)
F={'en':[
('How do I book, and what does it cost?','Reservations go through My Huatulco Vacations, who manage the villa. The rate depends on your dates: enter them on the booking page to see the grand total. They list a US$45 accidental damage insurance fee and a US$99 admin fee on every booking.'),
('What is the cancellation policy?','My Huatulco Vacations states that funds paid are non-refundable. You can move your dates without a change fee up to 30 days before arrival. Check the terms in your reservation confirmation before you pay.'),
('What time are check-in and check-out?','Check-in is after 3:00 PM and check-out is before 11:00 AM.'),
('Is there a minimum age to stay?','Yes. Every guest must be 12 or older.'),
('Are all four bedrooms the same?','No. Three suites have king beds. The queen suite doubles as the media room and has a daybed instead of a standard mattress. The primary suite is upstairs.'),
('Which beach is closest?','Playa Pescadores, a calm swimming cove, is 200 m away, two to three minutes on foot. Tangolunda Beach is about 300 m away, four to five minutes on foot.'),
('How do I get from the airport to the villa?','The villa is about 20 minutes from Huatulco International Airport (HUX). Take a fixed-rate taxi from the authorized desk, rent a car at the airport, or ask My Huatulco Vacations to arrange a transfer.'),
('What is included with my stay?','The salt pool, sauna, cold plunge, fitness room and Wi-Fi. Water is purified throughout the house, with a PURIKOR reverse osmosis system in the kitchen for drinking and cooking. The full list is on <a href="/home/">the villa page</a>.'),
('Can I arrange a private chef or grocery delivery?','Yes. Contact My Huatulco Vacations at least a week ahead.'),
('Is the villa suitable for guests with limited mobility?','No. My Huatulco Vacations lists the villa as not suitable for guests with mobility issues.'),
('Is there construction nearby?','Yes, there is construction around the property. Ask My Huatulco Vacations about your dates before you book.'),
('Can I bring a pet?','No. We don’t accept pets at this time. We can point you to pet-friendly places nearby.'),
('Who do I contact during my stay?','A property manager from My Huatulco Vacations meets you on arrival and is available throughout your stay.'),
('Do I need cash in Huatulco?','Some. Restaurants and most places take cards, but keep pesos for tips, taxis and small purchases. You can exchange money at the airport, and Scotiabank, BBVA and Banamex have ATMs in Santa Cruz. Tell your bank before you travel.')],
'es':[
('¿Cómo reservo y cuánto cuesta?','Las reservas se hacen con My Huatulco Vacations, que administra la villa. La tarifa depende de tus fechas: indícalas en la página de reservas para ver el total. Cada reserva incluye un cargo de US$45 por seguro de daños accidentales y US$99 de gastos administrativos.'),
('¿Cuál es la política de cancelación?','My Huatulco Vacations indica que los pagos no son reembolsables. Puedes cambiar tus fechas sin cargo hasta 30 días antes de la llegada. Revisa las condiciones en tu confirmación antes de pagar.'),
('¿Cuáles son los horarios de llegada y salida?','La llegada es después de las 3:00 p. m. y la salida, antes de las 11:00 a. m.'),
('¿Hay una edad mínima para alojarse?','Sí. Todos los huéspedes deben tener 12 años o más.'),
('¿Las cuatro habitaciones son iguales?','No. Tres suites tienen cama king size. La suite queen también es la sala de medios y tiene un diván cama (daybed) en lugar de un colchón estándar. La suite principal está en la planta alta.'),
('¿Qué playa queda más cerca?','Playa Pescadores, una caleta tranquila para nadar, está a 200 m, a dos o tres minutos a pie. La playa de Tangolunda está a unos 300 m, a cuatro o cinco minutos a pie.'),
('¿Cómo llego del aeropuerto a la villa?','La villa está a unos 20 minutos del Aeropuerto Internacional de Huatulco (HUX). Toma un taxi de tarifa fija en el módulo autorizado, renta un auto en el aeropuerto o pide a My Huatulco Vacations que organice tu traslado.'),
('¿Qué incluye mi estancia?','La piscina de agua salada, el sauna, la tina fría, el gimnasio y el Wi-Fi. El agua está purificada en toda la casa y la cocina tiene un sistema de ósmosis inversa PURIKOR para beber y cocinar. La lista completa está en <a href="/es/home/">la página de la villa</a>.'),
('¿Puedo contratar un chef privado o pedir despensa?','Sí. Contacta a My Huatulco Vacations con al menos una semana de anticipación.'),
('¿La villa es adecuada para personas con movilidad reducida?','No. My Huatulco Vacations indica que la villa no es adecuada para huéspedes con problemas de movilidad.'),
('¿Hay obras cerca?','Sí, hay construcción alrededor de la propiedad. Pregunta a My Huatulco Vacations por tus fechas antes de reservar.'),
('¿Puedo llevar mascotas?','No. Por ahora no aceptamos mascotas. Podemos sugerirte lugares cercanos que aceptan mascotas.'),
('¿A quién contacto durante mi estancia?','Una persona de My Huatulco Vacations te recibe al llegar y está disponible durante toda tu estancia.'),
('¿Necesito efectivo en Huatulco?','Sí, un poco. Los restaurantes y la mayoría de los lugares aceptan tarjeta, pero lleva pesos para propinas, taxis y compras pequeñas. Puedes cambiar dinero en el aeropuerto, y Scotiabank, BBVA y Banamex tienen cajeros en Santa Cruz. Avisa a tu banco antes de viajar.')]}
for l in F:
    chev=re.search(r'</h2>(<svg.*?</svg>)</summary>',D[l,'faq'],re.S)[1]
    rx(l,'faq',r'<div class="faq-list">.*?</div>\s*</section>','<div class="faq-list">'+''.join(f'<details class="qa"><summary><h2>{q}</h2>{chev}</summary><div class="ans"><p>{a}</p></div></details>' for q,a in F[l])+'</div>\n</section>')
    j={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":re.sub('<[^>]+>','',a)}} for q,a in F[l]]}
    rx(l,'faq',r'<script type="application/ld\+json">.*?</script>','<script type="application/ld+json">'+json.dumps(j,ensure_ascii=False)+'</script>')
    h={'en':'FAQs','es':'Preguntas frecuentes'}[l]
    rx(l,'index',r'(data-panel="faq".*?<div class="ln-col"><h3>)FAQ</h3>.*?</div>\s*</section>',lambda m:m[1]+h+'</h3>'+''.join(f'<details><summary>{q}<span aria-hidden="true">+</span></summary><div><p>{a}</p></div></details>' for q,a in F[l])+'</div>\n  </section>')
D['en','home']=D['en','home'].replace('en-suite','ensuite'); D['en','contact']=D['en','contact'].replace('<b>E-mail:</b>','<b>Email</b>')
D['en','index']=D['en','index'].replace('>Enquire</a>','>Email</a>')
for l in ('en','es'):
    o=D[l,'origins']; i=o.index('<main') if '<main' in o else o.index('<section')
    b=o[i:].replace('<p>"','<p>“').replace('"</p>','”</p>').replace('changed.</p><p>We hope','changed.</p><p>“We hope'); D[l,'origins']=o[:i]+b
D['en','faq']=D['en','faq'].replace('check-in and check-out?</h2>','check\u2011in and check\u2011out?</h2>')
D['es','home']=D['es','home'].replace('alt="King Suite"','alt="Suite king"').replace('alt="Queen Suite"','alt="Suite queen"').replace('Regadera exterior','Ducha exterior')
assert D['es','reviews'].count('</a></p>')
i=D['es','reviews'].index('class="rv-score"'); j=D['es','reviews'].index('</p>',i); D['es','reviews']=D['es','reviews'][:j]+'<br>Reseñas traducidas del inglés.'+D['es','reviews'][j:]
for k in D:
    if k[0]=='es': D[k]=re.sub('(?i)© 2026 el antídoto','© 2026 The Antidote',D[k]).replace('Reserva The Antidote</h','Reserva The\u00a0Antidote</h').replace(' a. m.','\u00a0a.\u00a0m.').replace(' p. m.','\u00a0p.\u00a0m.')
for l in ('en','es'):
    a='/assets/img/af1264a084-1536.webp 1536w'; assert a in D[l,'huatulco']
    D[l,'huatulco']=D[l,'huatulco'].replace(a,a+', /assets/img/af1264a084u-2048.webp 2048w, /assets/img/af1264a084u-3072.webp 3072w')
for k,t in D.items():
    open(S+path(*k),'w').write(t)
