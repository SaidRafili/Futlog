export const metadata = { title: 'Haqqında · Futlog' };

// same accounts as the footer (components/Footer.js); TikTok handle is a guess: change it if the account is named differently
const SOCIAL = [
  ['X', 'https://x.com/futloogcom', '@futloogcom'],
  ['Instagram', 'https://instagram.com/futloog', '@futloog'],
  ['LinkedIn', 'https://www.linkedin.com/company/futloog', 'Futlog'],
  ['TikTok', 'https://www.tiktok.com/@futloog', '@futloog'],
];

export default function Page() {
  return (
    <main className="info">
      <div className="info-main">
        <section id="about">
          <h1>Futlog haqqında</h1>
          <p className="lead">Planetin yarısı futbolu izləyir: təxminən 3,5 milyard insan. Amma onların demək olar ki, heç biri keçən ay nə izlədiyini deyə bilmir. Qışqıraraq sevindiyiniz qol, atanızla birlikdə izlədiyiniz matç, ürəyinizi qıran oyun: hamısı lentin içində itib-batır. Biz bunun baş vermədiyi yeri qururuq.</p>
          <p style={{marginTop:12}}>Futlog futbol azarkeşləri üçün gündəlik və nüfuz platformasıdır. Matçı bir neçə saniyəyə qeyd edin, qiymətləndirin, ona rəy yazın, növbətisinə proqnoz verin. Həvəskar azarkeşlər xatırlamaq üçün, bilikli azarkeşlər isə tanınmaq üçün gəlir.</p>
        </section>

        <section id="problem">
          <div className="sec-head"><h2>Problem</h2></div>
          <p>Azarkeşlər artıq hər gün futbolu qeyd edir, qiymətləndirir, müzakirə edir və təhlil edir, amma bunu hissə-hissə edirlər: nəticələr bir tətbiqdə, müzakirələr Reddit-də, təhlillər bloqlarda, fikirlər sosial şəbəkələrdə. Futlog-un etdiyini etmək dörd-beş tətbiq tələb edir və onların heç biri sizin kim olduğunuzu xatırlamır.</p>
          <p style={{marginTop:10}}>Oyunu həqiqətən başa düşən azarkeşləri heç kim tapa bilmir. Klublar, media və brendlər isə azarkeşlərin nə düşündüyünə dair strukturlaşdırılmış mənzərə olmadan onlara milyardlar xərcləyir. Təkcə azarkeş cəlbetməsi bazarının təxminən 8 milyard dollar olduğu və 2030-cu ilə qədər 20 milyard dolları keçəcəyi təxmin edilir.</p>
        </section>

        <section id="how">
          <div className="sec-head"><h2>Nələr edə bilərsiniz</h2></div>
          <ul>
            <li>Matçı bir neçə saniyəyə qeyd edin, baxılıb və ya bəyənilib kimi işarələyin.</li>
            <li>Matçı 10 üzərindən qiymətləndirin və rəy yazın.</li>
            <li>Növbəti matça proqnoz verin və reytinqlərdə yüksəlin.</li>
            <li>Şərhlərdə müzakirəyə qoşulun, icmanın matç təhlillərini və fikirlərini oxuyun.</li>
            <li>Digər azarkeşləri izləyin və onların paylaşımlarından lentinizdə xəbərdar olun.</li>
          </ul>
          <p style={{marginTop:10}}>Proqnozlar və reytinqlər futbolu kimin həqiqətən başa düşdüyünü üzə çıxarır və onları daha sağlam bir icmada birləşdirir. Hər addım başqasında olmayan strukturlaşdırılmış məlumat yaradır: yalnız nə baş verdiyini deyil, azarkeşlərin nə düşündüyünü və kimin haqlı olduğunu da.</p>
        </section>

        <section id="roadmap">
          <div className="sec-head"><h2>Hara gedirik</h2></div>
          <div className="card"><b>1. Pulsuz icma</b><p>Qeyd etmə, qiymətləndirmə, rəy yazma və proqnoz vermə hər azarkeş üçün pulsuzdur.</p></div>
          <div className="card"><b>2. Premium və sponsorluq</b><p>Premium abunəliklər və idman brendlərinin sponsorluğu.</p></div>
          <div className="card"><b>3. B2B azarkeş analitikası</b><p>Bu gün sorğulara arxalanan klublar, media və federasiyalar üçün anonimləşdirilmiş azarkeş rəyi və proqnoz məlumatları. Futez razılaşması barədə xəbərlər məhz bu aktivi təsvir edir: strukturlaşdırılmış tərəfdar məlumatları.</p></div>
          <p style={{marginTop:10}}>Futbol son fitlə bitmir və hər azarkeşin yolu özünə yer layiqdir. Təşəkkür edirik.</p>
        </section>

        <section id="faq">
          <div className="sec-head"><h2>Tez-tez verilən suallar</h2></div>
          <div className="card"><b>Futlog pulsuzdurmu?</b><p>Bəli. Baxmaq, qeyd etmək və şərh yazmaq pulsuzdur.</p></div>
          <div className="card"><b>Matç məlumatları haradan gəlir?</b><p>Komanda və matç təfərrüatları müxtəlif mənbələrdən dövri olaraq avtomatik yüklənir.</p></div>
          <div className="card"><b>Xətanı necə bildirim?</b><p>Bu səhifədəki əlaqə məlumatlarından istifadə edin və matça və ya paylaşıma keçid əlavə edin.</p></div>
        </section>

        <section id="copyright">
          <div className="sec-head"><h2>Müəllif hüquqları</h2><span className="muted">Son yenilənmə: 30 oktyabr 2026</span></div>
          <div className="card"><b>Futlog-a məxsus olanlar</b><p>Futlog adı, loqosu, saytın dizaynı, maketi, mənbə kodu və özümüzün yazdığımız mətnlər (məsələn, bu səhifə və yardım məzmunumuz) © 2026 Futlog. Bütün hüquqlar qorunur. Yazılı icazəmiz olmadan onları kopyalamaq, yenidən satmaq və ya yenidən dərc etmək olmaz.</p></div>
          <div className="card"><b>Sizə məxsus olanlar</b><p>Paylaşdığınız hər şey üzərində tam mülkiyyət və müəllif hüquqları sizdə qalır: paylaşımlar, rəylər, şərhlər, qiymətlər, bioqrafiya, profil şəkli, banner və paylaşım şəkilləri. Futlog sizin işinizə mülkiyyət iddia etmir, adınız və ya istifadəçi adınız müəllif kimi onunla birlikdə qalır.</p></div>
          <div className="card"><b>Bizə verdiyiniz lisenziya</b><p>Saytı işlətmək üçün siz Futlog-a məzmununuzu Futlog-da və onun önizləmələrində (məsələn, paylaşım keçid kimi paylaşılanda) saxlamaq, göstərmək, ölçüsünü dəyişmək və yaymaq üçün pulsuz, qeyri-eksklüziv, ümumdünya lisenziyası verirsiniz. Bu lisenziya yalnız xidməti işlətmək üçündür və başqalarının artıq sitat gətirdiyi və ya paylaşdığı nüsxələr, həmçinin öz qrafiki üzrə müddəti bitən müntəzəm ehtiyat nüsxələr istisna olmaqla, məzmunu və ya hesabınızı sildiyiniz zaman başa çatır.</p></div>
          <div className="card"><b>Başqalarının məzmunu</b><p>Digər üzvlər paylaşdıqlarının sahibidir. Qanunun icazə verdiyi qısa sitatlar istisna olmaqla, onların paylaşımlarını, rəylərini və ya şəkillərini icazəsiz başqa yerdə kopyalamayın. Yalnız özünüzün yaratdığınız və ya paylaşmaq hüququnuz olan şəkilləri, mətnləri və ya media faylları paylaşın, mənbə varsa onu göstərin.</p></div>
          <div className="card"><b>Futbol adları, gerblər və loqolar</b><p>Komanda adları, klub gerbləri, turnir loqoları və oyunçu adları müvafiq sahiblərinə (klublara, liqalara, federasiyalara və hüquq sahiblərinə) məxsusdur. Onlar Futlog-da yalnız komandaları və matçları müəyyən etmək üçün göstərilir. Futlog müstəqil azarkeş layihəsidir və heç bir klub, liqa və ya idarəedici orqanla əlaqəli deyil, onlar tərəfindən sponsorluq olunmur və ya təsdiqlənmir.</p></div>
          <div className="card"><b>Matç faktları və məlumatlar</b><p>Oyun cədvəli, tarixlər və yekun hesablar kimi faktlar heç kimə məxsus deyil. Onların bizim seçimimiz, düzülüşümüz və təsvirlərimiz, habelə üzərində olan qiymətlər və rəylər yuxarıda göstərildiyi kimi qorunur. Biz matç görüntülərini, yayım kadrlarını və şərhləri göstərmirik.</p></div>
          <div className="card"><b>Müəllif hüquqları şikayətləri</b><p>Futlog-dakı hansısa məzmunun sizin işinizi kopyaladığını və ya hüquqlarınızı pozduğunu düşünürsünüzsə, məzmuna keçid, işinizin təsviri və əlaqə məlumatlarınızla birlikdə <a className="lnk" href="mailto:futlogcom@gmail.com">futlogcom@gmail.com</a> ünvanına yazın. Şikayətlərə operativ baxırıq, baxış zamanı məzmunu silə və ya deaktiv edə bilərik, təkrar pozuntu edənlərin hesablarını bağlaya bilərik.</p></div>
        </section>

        <section id="privacy">
          <div className="sec-head"><h2>Məxfilik və şərtlər</h2></div>
          <p>Hesab yaratmaq üçün adınızı, istifadəçi adınızı, e-poçt ünvanınızı və təhlükəsiz şəkildə hash edilmiş parolunuzu saxlayırıq (parolunuzu heç vaxt oxuna bilən formada saxlamırıq). Həmçinin paylaşmağı seçdiyiniz məlumatları saxlayırıq: profiliniz, qiymətlər, şərhlər, rəylər, paylaşımlar və şəkillər. Sizi hesabda saxlamaq üçün tək giriş kukisindən istifadə edirik və şəxsi məlumatlarınızı satmırıq. E-poçt ünvanınız heç vaxt ictimai göstərilmir.</p>
          <p>Futlog-dan istifadə etməklə siz digər azarkeşlərə hörmətlə yanaşmağa, yalnız paylaşmaq hüququnuz olan məzmunu paylaşmağa və qanunsuz, təhqiramiz və ya aldadıcı heç nə paylaşmamağa razılıq verirsiniz. Bu qaydaları pozan məzmunu və ya hesabları silə bilərik. Paylaşımlarınızı və profilinizi istənilən vaxt redaktə edə və ya silə bilərsiniz. Hesabınızın və məlumatlarınızın silinməsi üçün əlaqə qutusundakı ünvana yazın. Bu qısa xülasədir və buraxılışdan əvvəl tam şərtlərlə əvəz olunacaq; bu səhifə hüquqi məsləhət deyil.</p>
        </section>
      </div>

      <aside className="info-side" id="contact" aria-label="Əlaqə">
        <div className="sec-head"><h2>Əlaqə</h2></div>
        <p>Suallarınız, düzəlişləriniz və ya ideyalarınız var? Hamısını oxuyuruq.</p>
        <div className="card">
          <b>E-poçt</b>
          <p><a className="lnk" href="mailto:futlogcom@gmail.com">futlogcom@gmail.com</a></p>
        </div>
        <div className="card">
          <b>Bizi izləyin</b>
          <ul className="info-social">
            {SOCIAL.map(([name, href, label]) => (
              <li key={name}><span>{name}</span><a className="lnk" href={href} target="_blank" rel="noopener noreferrer">{label}</a></li>
            ))}
          </ul>
        </div>
        <p className="muted">Xəta bildirirsiniz? Matça və ya paylaşıma keçid əlavə edin.</p>
      </aside>
    </main>
  );
}
