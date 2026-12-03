// ============================================================
//  ТУТ ТВОИ СЛОВА. Меняй что хочешь, сохрани и обнови страницу.
//  Каждая фраза в кавычках, после неё запятая.
// ============================================================

const CONFIG = {

  // Твой телеграм (без @) — ссылка внизу слева
  telegram: "nampannio",

  // Строчки про тебя — появляются между видео по очереди, в самом начале
  //   "#languages" — на этом месте появится ряд с языками программирования
  //   "> текст"    — строчка печатается буква за буквой, как в терминале
  about: [
    "my name is Kurman.",
    "I am 18.",
    "I write code.",
    "> status: future software engineer",
    "#languages",
    "programming is not for the lazy.",
    "work. and keep working.",
    "one day I will be a successful programmer.",
    "not today. but one day."
  ],

  // Языки программирования — убери или добавь свои
  languages: ["C", "C++", "Python", "JavaScript", "HTML", "CSS"],

  // Цитаты про IT — идут дальше по ленте, по кругу
  quotes: [
    ["Talk is cheap. Show me the code.", "Linus Torvalds"],
    ["First, solve the problem. Then, write the code.", "John Johnson"],
    ["Any fool can write code that a computer can understand. Good programmers write code that humans can understand.", "Martin Fowler"],
    ["Simplicity is prerequisite for reliability.", "Edsger W. Dijkstra"],
    ["The best way to predict the future is to invent it.", "Alan Kay"],
    ["Make it work, make it right, make it fast.", "Kent Beck"],
    ["Programs must be written for people to read, and only incidentally for machines to execute.", "Harold Abelson"],
    ["Code is like humor. When you have to explain it, it's bad.", "Cory House"],
    ["Stay hungry. Stay foolish.", "Steve Jobs"],
    ["The only way to learn a new programming language is by writing programs in it.", "Dennis Ritchie"],
    ["C makes it easy to shoot yourself in the foot; C++ makes it harder, but when you do, it blows your whole leg off.", "Bjarne Stroustrup"],
    ["It's not a bug — it's an undocumented feature.", "unknown"]
  ],

  // ПАСХАЛКИ
  secrets: {
    dexter: "I write code. every single day.",            // нажать на парня с газетой
    focus:  "programming is not for the lazy.",           // нажать на focus
    eyes:   "while you sleep, I debug.",                  // нажать на чёрно-белые глаза
    dot:    "you found the dot. tg: @nampannio",          // маленькая точка справа внизу
    typed:  "Kurman. 18. programmer. work and keep working."   // напечатать на клавиатуре секретное слово
  },

  // Секретное слово для пасхалки №6 (латиницей или по-русски, маленькими буквами)
  secretWord: "who",

  // Пин-арты, которые висят рядом с видео (по одному в ряд, по очереди).
  // Новую картинку положи в assets/img и добавь сюда строчку.
  //   style: cut (вырезанная картинка), ink (чёрный рисунок станет светлым)
  //   w: размер (примерно сколько процентов ширины экрана)
  //   secret: какую пасхалку показать при нажатии (можно не писать)
  // Убранные картинки остались в assets/img: sakura, ears, skeleton, hand, lelouch,
  // sketch, portal, checker, chrollo, chrollo-book — их можно вернуть строчкой сюда.
  pins: [
    { src: "assets/img/dexter.png",  style: "dexter", w: 24, secret: "dexter" },
    { src: "assets/img/smoker.png",  style: "cut",    w: 22 },
    { src: "assets/img/focus.png",   style: "focus",  w: 22, secret: "focus" },
    { src: "assets/img/samurai.png", style: "cut",    w: 23 },
    { src: "assets/img/eyes.png",    style: "eyes",   w: 21, secret: "eyes" }
  ]
};
