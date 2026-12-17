import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../icons';
import Img from '../components/Img';

type LessonSection = {
  heading: string;
  text: string;
  bullets?: string[];
};

type Lesson = {
  n: string;
  title: string;
  desc: string;
  meta: string;
  sections: LessonSection[];
  tip: string;
};

const LESSONS: Lesson[] = [
  {
    n: '01',
    title: 'Дізнайтеся, як влаштований дрон',
    desc: 'Рама, мотори, ESC, контролер, пропелери, акумулятор і FPV-система: роль кожної деталі.',
    meta: 'Для початківців / 8 хв',
    sections: [
      {
        heading: 'Силова установка та несуча конструкція',
        text: 'Будь-який FPV-квадрокоптер тримається на рамі, яка приймає удари при падіннях і задає розмір пропелерів (3″, 5″, 7″ тощо). На промені рами кріпляться 4 безколекторні мотори, а пропелери (2 CW і 2 CCW) створюють підйомну тягу.',
        bullets: [
          'Рама (Frame): визначає колісну базу, розмір пропелерів та посадкові місця для електроніки.',
          'Мотори (Motors): маркуються як 2207 1950KV — перші 4 цифри це розмір статора, KV — оберти на 1 Вольт.',
          'Пропелери (Props): мають діаметр (наприклад 5.1″), крок (4.66″) і кількість лопатей (найчастіше 3).',
        ],
      },
      {
        heading: 'Електроніка керування: FC, ESC та радіоканал',
        text: 'Польотний контролер (FC) — це «мозок» дрона, який зчитує дані з гіроскопа тисячі разів на секунду та стабілізує політ. Регулятор обертів (ESC 4-in-1) отримує команди від FC (протокол DShot) і подає трифазний струм на кожен мотор.',
        bullets: [
          'FC (Flight Controller): процесори F405 / F7 / H7, прошивка Betaflight.',
          'ESC: обирається із запасом за струмом (наприклад, 45–55 А для 5″ дрона).',
          'RX (Приймач): приймає команди з пульта (ELRS 2.4 ГГц / 915 МГц або TBS Crossfire).',
          'VTX + Камера: передає відео з дрона на окуляри/шолом (Analog, DJI O3/O4, Walksnail, HDZero).',
        ],
      },
    ],
    tip: 'Порада: для першого дрона найзручніше обирати готовий стек (FC + ESC одного виробника), щоб шлейф між платами підходив без перепаювання роз’ємів.',
  },
  {
    n: '02',
    title: 'Основи сумісності компонентів',
    desc: 'Звіряйте кріплення, зазори, напругу та протоколи. Однаковий роз’єм не гарантує сумісності.',
    meta: 'Для початківців / 10 хв',
    sections: [
      {
        heading: 'Механічна сумісність (Кріплення та зазори)',
        text: 'Перше, що потрібно перевірити перед покупкою — чи стануть деталі фізично на обрану раму.',
        bullets: [
          'Кріплення стеку (FC/ESC): стандартні розміри отворів — 30.5×30.5 мм (для 5–7″), 20×20 мм (компактні 3–5″) та 16×16 мм (мікродрони).',
          'Кріплення моторів: 16×16 мм (більшість 2207/2306 моторів) або 19×19 мм (більші 2806.5 мотори для 7″).',
          'Зазор пропелерів: діаметр пропелера не повинен перевищувати максимальний розмір рами (max_prop_inch), інакше лопаті чіплятимуть стійки або камеру.',
        ],
      },
      {
        heading: 'Електрична сумісність (Напруга S та струм)',
        text: 'Кожен компонент розрахований на певну кількість банок акумулятора (S). Перевищення напруги миттєво спалює електроніку.',
        bullets: [
          '4S (14.8–16.8 В): зазвичай поєднується з моторами ~2400–2750KV для 5″.',
          '6S (22.2–25.2 В): сучасний стандарт для 5–7″ з моторами ~1750–1950KV (менші просідання напруги).',
          'Струмове навантаження: сумарний піковий струм 4 моторів не повинен перевищувати можливості акумулятора (Ємність А·год × C-рейтинг) та номінал ESC.',
        ],
      },
    ],
    tip: 'У розділі «Перевірка збірки» TechnoKit автоматично перевіряє всі 6 параметрів сумісності й підкаже заміну, якщо щось не підходить.',
  },
  {
    n: '03',
    title: 'Підберіть збалансований комплект деталей',
    desc: 'Рама → пропелер → мотор → ESC → акумулятор. Звіряйте поєднання з тестами виробника.',
    meta: 'Для початківців / 15 хв',
    sections: [
      {
        heading: 'Правильна послідовність підбору збірки',
        text: 'Досвідчені збирачі завжди підбирають деталі від задачі, а не випадковим чином:',
        bullets: [
          'Крок 1. Клас і рама: для фристайлу — 5″ (Nazgul5, Mark5), для далеких польотів — 7″ (Chimera7, Mark4-7), для легких польотів — 3.5–4″.',
          'Крок 2. Пропелери та мотори: під 5″ — пропелери 5.1″ і мотори 2207/2306; під 7″ — пропелери 7″ і мотори 2806.5 (1300KV).',
          'Крок 3. Стек (ESC + FC): 45–55 А ESC з процесором F405 або F722.',
          'Крок 4. Акумулятор: для 5″ 6S — 1300–1500 мА·год LiPo (100–150C) з роз’ємом XT60; для 7″ Long Range — Li-ion 4000+ мА·год.',
        ],
      },
      {
        heading: 'Баланс ваги та тяги',
        text: 'Занадто важкий акумулятор на 5″ фристайл-дроні погіршить керованість і перегріє мотори. Орієнтир злітної ваги для 5″ збірки (без GoPro) — 550–680 г.',
      },
    ],
    tip: 'Перегляньте вкладку «Дрони → Готові збірки» — там є перевірені еталонні конфігурації, які можна відкрити в конструкторі в 1 клік.',
  },
  {
    n: '04',
    title: 'Підготуйте робоче місце до складання',
    desc: 'Підготуйте інструменти й схеми. Сплануйте проводку, ізоляцію та перевірку полярності.',
    meta: 'Для початківців / 12 хв',
    sections: [
      {
        heading: 'Необхідні інструменти',
        text: 'Якісна пайка — запорука того, що дрон не вимкнеться в повітрі від вібрацій.',
        bullets: [
          'Паяльник потужністю від 60 Вт із жалом «клин» або «топорик» (для товстих силових проводів XT60 потрібне 380–420 °C).',
          'Припій 63/37 (або 60/40) з каніфоллю + якісний флюс (наприклад, RMA-223) та ізопропіловий спирт для відмивання.',
          'Мультиметр (обов’язково для перевірки на коротке замикання!) та Smoke Stopper (запобіжник при першому ввімкненні).',
          'Набір шестигранників 1.5 мм і 2.0 мм, фіксатор різьби (синій Loctite) для гвинтів моторів.',
        ],
      },
      {
        heading: 'Правило першого ввімкнення',
        text: 'Ніколи не підключайте акумулятор напряму після пайки! Спочатку продзвоніть силові контакти (+ і −) мультиметром у режимі прозвонки, а потім підключайте батарею через Smoke Stopper.',
      },
    ],
    tip: 'Завжди припаюйте великий електролітичний конденсатор (наприклад, 35V 1000uF, що йде в комплекті з ESC) до силових контактів живлення — він гасить високовольтні сплески при гальмуванні моторів.',
  },
  {
    n: '05',
    title: 'Безпечне поводження з LiPo',
    desc: 'Заряджайте LiPo під наглядом за інструкцією. Не використовуйте пошкоджені чи здуті акумулятори.',
    meta: 'Для початківців / 10 хв',
    sections: [
      {
        heading: 'Напруга та режим зберігання (Storage)',
        text: 'Літій-полімерні (LiPo) акумулятори дуже чутливі до неправильної напруги. На одну банку (1S) діють чіткі межі:',
        bullets: [
          '4.20 В — максимальний заряд (не залишайте батарею повністю зарядженою довше 1–2 днів, вона деградує).',
          '3.80–3.85 В — напруга зберігання (Storage). Завжди переводьте в цей режим після польотів.',
          '3.50 В — безпечний мінімум для посадки під навантаженням. Нижче 3.0 В на банку акумулятор може втратити ємність безповоротно.',
        ],
      },
      {
        heading: 'Правила пожежної безпеки',
        text: 'LiPo акумулятори містять велику енергію і при пробитті або перезаряді можуть загорітися.',
        bullets: [
          'Заряджайте лише в режимі Balance Charge струмом не вище 1C (для 1400 мА·год це 1.4 А).',
          'Ніколи не залишайте зарядку без нагляду та зберігайте батареї у вогнетривкому LiPo-пакеті або металевому кейсі.',
          'Якщо батарея здулася, пробита або має сильний солодкуватий запах — утилізуйте її (попередньо розрядивши в нуль).',
        ],
      },
    ],
    tip: 'Для далеких польотів замість LiPo часто використовують Li-ion збірки (наприклад, Molicel P42A): вони мають більшу ємність на грам ваги і розряджаються аж до 2.8–3.0 В на банку, але не люблять високих пікових струмів.',
  },
  {
    n: '06',
    title: 'Перевірка перед польотом',
    desc: 'Перевірте кріплення, керування й failsafe. Для стендових тестів зніміть пропелери.',
    meta: 'Для початківців / 10 хв',
    sections: [
      {
        heading: 'Налаштування в Betaflight (БЕЗ ПРОПЕЛЕРІВ!)',
        text: 'Будь-які тести на столі при підключеному USB та акумуляторі проводяться виключно зі знятими пропелерами.',
        bullets: [
          'Перевірте напрямок обертання кожного мотора (Props In або Props Out) у вкладці Motors.',
          'Перевірте реакцію 3D-моделі дрона в Betaflight: нахили мають точно відповідати рухам плати.',
          'Налаштуйте перемикачі Arm (армінг), режими польоту (Acro / Angle) та Beeper (пищалка для пошуку в траві).',
          'Обов’язково перевірте Failsafe: при вимкненні пульта дрон повинен миттєво зупинити мотори (Drop), а не полетіти в невідомому напрямку.',
        ],
      },
      {
        heading: 'Передпольотний чеклист у полі',
        text: 'Перед першим злетом переконайтеся, що всі гайки пропелерів затягнуті, антена VTX надійно прикручена (вмикати VTX без антени заборонено — він згорить!), а напруга на окулярах в нормі.',
      },
    ],
    tip: 'Перед першим зльотом на новому дроні зробіть короткий тестовий підйом (hover) на висоті 0.5 м у чистому полі без людей, щоб переконатися у відсутності вібрацій та правильності напрямку пропелерів.',
  },
];

const KEY = 'technokit:lessons:v1';

export default function Learn() {
  const [doneSet, setDoneSet] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(doneSet)); } catch { /* ignore */ }
  }, [doneSet]);

  useEffect(() => {
    if (!activeLesson) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setActiveLesson(null); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [activeLesson]);

  const toggle = (n: string) => setDoneSet((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));
  const markDone = (n: string) => setDoneSet((cur) => (cur.includes(n) ? cur : [...cur, n]));
  const isDone = (n: string) => doneSet.includes(n);
  const done = LESSONS.filter((l) => isDone(l.n)).length;
  const next = LESSONS.find((l) => !isDone(l.n));

  const activeIdx = activeLesson ? LESSONS.findIndex((l) => l.n === activeLesson.n) : -1;

  return (
    <div className="page-flush">
      <section className="progress-band">
        <div className="progress-band__in">
          <h1 className="h-page">Навчання</h1>
          <p className="muted">
            {next
              ? `${done ? 'Продовжуйте' : 'Почніть з'} урок${done ? '' : 'у'} ${Number(next.n)}: ${next.title.charAt(0).toLowerCase()}${next.title.slice(1)}.`
              : 'Усі уроки пройдено. Перейдіть до вибору деталей і перевірки збірки.'}
          </p>
          <div className="progress-band__row">
            <span className="muted">Пройдено {done} з {LESSONS.length}</span>
            <span className="muted">{next ? `Далі — урок ${Number(next.n)}` : 'Готово'}</span>
          </div>
          <div className="track track--lg"><i style={{ width: `${(done / LESSONS.length) * 100}%` }} /></div>
          <button
            type="button"
            className="btn btn--primary btn--xs"
            onClick={() => setActiveLesson(next ?? LESSONS[0])}
          >
            {done ? 'Продовжити урок' : 'Почати навчання'} <Icon name="arrowRight" />
          </button>
        </div>
      </section>

      <section id="lessons" className="lessons">
        <h2 className="h-page">Уроки</h2>
        <p className="muted">Проходьте уроки послідовно. Натисніть на урок, щоб відкрити матеріал курсу.</p>
        <div className="lgrid">
          {LESSONS.map((l, i) => {
            const ok = isDone(l.n);
            const progress = ok ? 100 : 0;
            return (
              <article key={l.n} className="lesson">
                <header><span className="lesson__n">{l.n}</span></header>
                <div className="lesson__body">
                  <h3>
                    <button type="button" className="pcard__title-btn" onClick={() => setActiveLesson(l)}>
                      {l.title}
                    </button>
                  </h3>
                  <button type="button" className="lesson__img-btn" onClick={() => setActiveLesson(l)} aria-label={`Відкрити урок ${l.n}`}>
                    <Img id={`lesson${i + 1}`} className="lesson__img" label={`Урок ${l.n}`} />
                  </button>
                  <p className="muted">{l.desc}</p>
                  <div className="lprog">
                    <div><span>{ok ? 'Пройдено' : 'Прогрес'}</span><b className={ok ? 't-accent' : ''}>{progress}%</b></div>
                    <div className="track"><i style={{ width: `${progress}%` }} /></div>
                  </div>
                </div>
                <footer>
                  <span className="muted">{l.meta}</span>
                  <button className="read" aria-pressed={ok} onClick={() => setActiveLesson(l)}>
                    {ok ? 'Переглянути' : 'Читати урок'} <Icon name={ok ? 'circleCheck' : 'arrowRight'} size={14} />
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      <section className="before">
        <div className="safety">
          <Icon name="shieldAlert" className="t-accent" />
          <div>
            <b className="t-accent">Перед подачею живлення</b>
            <p className="muted">Ці уроки — вступ, а не повна інструкція зі складання чи польоту. Керуйтеся характеристиками й інструкціями виробника щодо сумісності, складання та безпеки. Якщо параметр, підключення або дія незрозумілі, зупиніться й проконсультуйтеся з досвідченим збирачем до подачі живлення.</p>
          </div>
        </div>
        <div className="practice">
          <div>
            <h2>Оберіть деталі й перевірте сумісність</h2>
            <p className="muted">Після уроків перегляньте список обраних деталей. Порівняння — лише початкова перевірка, а не підтвердження безпеки.</p>
          </div>
          <div className="practice__actions">
            <Link to="/catalog" className="btn btn--secondary">Обрати деталі <Icon name="arrowUpRight" /></Link>
            <Link to="/checker" className="btn btn--secondary">Перевірка сумісності <Icon name="arrowUpRight" /></Link>
            <Link to="/drones" className="btn btn--tertiary">Готові збірки <Icon name="arrowUpRight" /></Link>
          </div>
        </div>
      </section>

      {activeLesson && (
        <div className="modal-backdrop" onClick={() => setActiveLesson(null)} role="dialog" aria-modal="true" aria-labelledby="lesson-modal-title">
          <div className="modal modal--lesson" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal__close" onClick={() => setActiveLesson(null)} aria-label="Закрити урок">
              <Icon name="x" size={18} />
            </button>

            <div className="lesson-modal__head">
              <span className="lesson-modal__badge">Урок {activeLesson.n} · {activeLesson.meta}</span>
              <h2 id="lesson-modal-title">{activeLesson.title}</h2>
            </div>

            <div className="lesson-modal__img">
              <Img id={`lesson${activeIdx + 1}`} alt={activeLesson.title} />
            </div>

            <div className="lesson-modal__content">
              {activeLesson.sections.map((sec) => (
                <section key={sec.heading} className="lesson-modal__sec">
                  <h3>{sec.heading}</h3>
                  <p>{sec.text}</p>
                  {sec.bullets && (
                    <ul>
                      {sec.bullets.map((b) => <li key={b}>{b}</li>)}
                    </ul>
                  )}
                </section>
              ))}
              <div className="lesson-modal__tip">
                <Icon name="info" size={16} />
                <span>{activeLesson.tip}</span>
              </div>
            </div>

            <div className="lesson-modal__foot">
              <button
                type="button"
                className={`btn btn--sm ${isDone(activeLesson.n) ? 'btn--secondary' : 'btn--primary'}`}
                onClick={() => toggle(activeLesson.n)}
              >
                <Icon name="circleCheck" size={15} />
                {isDone(activeLesson.n) ? 'Урок пройдено (зняти)' : 'Позначити як пройдений'}
              </button>

              <div className="lesson-modal__nav">
                {activeIdx > 0 && (
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => setActiveLesson(LESSONS[activeIdx - 1])}>
                    <Icon name="arrowLeft" size={14} /> Попередній
                  </button>
                )}
                {activeIdx < LESSONS.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => {
                      markDone(activeLesson.n);
                      setActiveLesson(LESSONS[activeIdx + 1]);
                    }}
                  >
                    Наступний урок <Icon name="arrowRight" size={14} />
                  </button>
                ) : (
                  <Link
                    to="/catalog"
                    className="btn btn--primary btn--sm"
                    onClick={() => { markDone(activeLesson.n); setActiveLesson(null); }}
                  >
                    Перейти в каталог <Icon name="arrowRight" size={14} />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
