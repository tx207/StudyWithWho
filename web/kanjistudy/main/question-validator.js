(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuestionValidator = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

  const VOCAB_TYPES = {
    V01: { code: 'V01', name: 'Kanji Reading', nameVi: 'Đọc Kanji (漢字読み)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    V02: { code: 'V02', name: 'Orthography', nameVi: 'Viết Kanji / Chính tả (表記)', levels: ['N5', 'N4', 'N3', 'N2'] },
    V03: { code: 'V03', name: 'Word Formation', nameVi: 'Cấu tạo từ (語形成)', levels: ['N2'] },
    V04: { code: 'V04', name: 'Contextually-defined Expressions', nameVi: 'Từ vựng theo ngữ cảnh (文脈規定)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    V05: { code: 'V05', name: 'Paraphrases', nameVi: 'Từ đồng nghĩa / Diễn đạt tương đương (言い換え類義)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    V06: { code: 'V06', name: 'Usage', nameVi: 'Cách dùng từ (用法)', levels: ['N4', 'N3', 'N2', 'N1'] }
  };

  const GRAMMAR_TYPES = {
    G01: { code: 'G01', name: 'Sentential Grammar 1', nameVi: 'Ngữ pháp câu 1 – Chọn mẫu ngữ pháp', official: true, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G02: { code: 'G02', name: 'Sentential Grammar 2', nameVi: 'Ngữ pháp câu 2 – Sắp xếp câu (★)', official: true, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G03: { code: 'G03', name: 'Text Grammar', nameVi: 'Ngữ pháp đoạn văn – Điền vào đoạn văn', official: true, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G04: { code: 'G04', name: 'Particle Selection', nameVi: 'Chọn trợ từ (助詞)', official: false, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G05: { code: 'G05', name: 'Verb Conjugation', nameVi: 'Chia thể động từ (動詞活用)', official: false, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G06: { code: 'G06', name: 'Adjective Conjugation', nameVi: 'Chia tính từ (形容詞活用)', official: false, levels: ['N5', 'N4', 'N3'] },
    G07: { code: 'G07', name: 'Grammar Comparison', nameVi: 'So sánh cấu trúc ngữ pháp', official: false, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G08: { code: 'G08', name: 'Error Correction', nameVi: 'Tìm và sửa lỗi ngữ pháp', official: false, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G09: { code: 'G09', name: 'Sentence Transformation', nameVi: 'Chuyển đổi câu tương đương', official: false, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G10: { code: 'G10', name: 'Contextual Grammar', nameVi: 'Ngữ pháp theo ngữ cảnh hội thoại', official: false, levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    G11: { code: 'G11', name: 'Grammar Combination', nameVi: 'Kết hợp mẫu ngữ pháp', official: false, levels: ['N4', 'N3', 'N2', 'N1'] },
    G12: { code: 'G12', name: 'Conditional Grammar', nameVi: 'Câu điều kiện (と・ば・たら・なら)', official: false, levels: ['N4', 'N3', 'N2', 'N1'] }
  };

  const PARTICLE_TYPES = {
    P01: { code: 'P01', name: 'Single Particle', nameVi: '1. Chọn một trợ từ' },
    P02: { code: 'P02', name: 'Multi-blank Particle', nameVi: '2. Điền nhiều trợ từ' },
    P03: { code: 'P03', name: 'Contrastive Pairs', nameVi: '3. Phân biệt các cặp trợ từ' },
    P04: { code: 'P04', name: 'Particle Error Spotting', nameVi: '4. Tìm lỗi sử dụng trợ từ' },
    P05: { code: 'P05', name: 'Contextual Completion', nameVi: '5. Hoàn thành câu theo ngữ cảnh' },
    P06: { code: 'P06', name: 'Sentence Ordering', nameVi: '6. Sắp xếp câu sử dụng trợ từ' },
    P07: { code: 'P07', name: 'Passage Particle Role', nameVi: '7. Đọc đoạn văn & xác định vai trò trợ từ' }
  };

  const READING_TYPES = {
    R01: { code: 'R01', name: 'Short Passage', nameVi: 'Đọc hiểu đoạn ngắn (短文)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    R02: { code: 'R02', name: 'Mid-size Passage', nameVi: 'Đọc hiểu đoạn trung bình (中文)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    R03: { code: 'R03', name: 'Long Passage', nameVi: 'Đọc hiểu đoạn dài (長文)', levels: ['N3', 'N2', 'N1'] },
    R04: { code: 'R04', name: 'Integrated Comprehension', nameVi: 'Đọc hiểu tổng hợp A & B (統合理解)', levels: ['N2', 'N1'] },
    R05: { code: 'R05', name: 'Thematic Comprehension', nameVi: 'Đọc hiểu chủ đề (主張理解)', levels: ['N3', 'N2', 'N1'] },
    R06: { code: 'R06', name: 'Information Retrieval', nameVi: 'Tìm kiếm thông tin (情報検索)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] }
  };

  const LISTENING_TYPES = {
    L01: { code: 'L01', name: 'Task-based Comprehension', nameVi: 'Hiểu nhiệm vụ (課題理解)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    L02: { code: 'L02', name: 'Comprehension of Key Points', nameVi: 'Hiểu điểm chính (ポイント理解)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    L03: { code: 'L03', name: 'Comprehension of General Outline', nameVi: 'Hiểu khái quát (概要理解)', levels: ['N3', 'N2', 'N1'] },
    L04: { code: 'L04', name: 'Verbal Expressions', nameVi: 'Diễn đạt bằng lời (発話表現)', levels: ['N5', 'N4'] },
    L05: { code: 'L05', name: 'Quick Response', nameVi: 'Phản hồi nhanh (即時応答)', levels: ['N5', 'N4', 'N3', 'N2', 'N1'] },
    L06: { code: 'L06', name: 'Integrated Comprehension', nameVi: 'Nghe hiểu tổng hợp (統合理解)', levels: ['N2', 'N1'] }
  };

  const PARTICLE_KNOWLEDGE_GROUPS = {
    N5: [
      { particle: 'は', roleVi: 'Chủ đề câu (Topic marker)', minnaLessons: [1, 2, 3] },
      { particle: 'が', roleVi: 'Chủ ngữ mới / Đối tượng năng lực, sở thích, tồn tại', minnaLessons: [9, 10, 18] },
      { particle: 'を', roleVi: 'Tân ngữ trực tiếp / Điểm đi qua, rời khỏi', minnaLessons: [6, 13, 16] },
      { particle: 'に', roleVi: 'Thời điểm cụ thể, nơi tồn tại, đích đến, người nhận', minnaLessons: [4, 5, 7, 10] },
      { particle: 'で', roleVi: 'Nơi diễn ra hành động, phương tiện, nguyên nhân, phạm vi', minnaLessons: [5, 6, 7, 12] },
      { particle: 'へ', roleVi: 'Hướng di chuyển', minnaLessons: [5] },
      { particle: 'と', roleVi: 'Liệt kê đầy đủ, cùng với, trích dẫn', minnaLessons: [4, 5, 21] },
      { particle: 'も', roleVi: 'Cũng / nhấn mạnh phủ định toàn phần', minnaLessons: [1, 3, 11] },
      { particle: 'の', roleVi: 'Sở hữu, bổ nghĩa danh từ, danh từ hóa', minnaLessons: [1, 2, 18] },
      { particle: 'から', roleVi: 'Điểm xuất phát thời gian/không gian, nguyên nhân', minnaLessons: [4, 9] },
      { particle: 'まで', roleVi: 'Giới hạn đến (thời gian/không gian)', minnaLessons: [4] },
      { particle: 'や', roleVi: 'Liệt kê không đầy đủ (ví dụ như...)', minnaLessons: [10] },
      { particle: 'ね', roleVi: 'Xác nhận, đồng cảm cuối câu', minnaLessons: [1, 8] },
      { particle: 'よ', roleVi: 'Nhấn mạnh thông tin mới cho người nghe', minnaLessons: [2, 8] }
    ],
    N4: [
      { particle: 'しか', roleVi: 'Chỉ... (luôn đi với động từ phủ định)', minnaLessons: [27] },
      { particle: 'だけ', roleVi: 'Chỉ... (dùng được với khẳng định & phủ định)', minnaLessons: [11, 27] },
      { particle: 'でも', roleVi: 'Gợi ý ví dụ ("chẳng hạn như"), ngay cả', minnaLessons: [26, 36] },
      { particle: 'より', roleVi: 'So sánh hơn ("hơn là...")', minnaLessons: [12] },
      { particle: 'ほど', roleVi: 'Mức độ / So sánh không bằng (với phủ định)', minnaLessons: [12, 34] },
      { particle: 'など', roleVi: 'Vân vân, liệt kê đại diện', minnaLessons: [10, 38] },
      { particle: 'までに', roleVi: 'Hạn chót phải hoàn thành trước thời điểm', minnaLessons: [32, 40] },
      { particle: 'について', roleVi: 'Về chủ đề / nội dung gì đó', minnaLessons: [28, 42] }
    ],
    N3: [
      { particle: 'によって', roleVi: 'Tùy theo / Bởi (bị động sáng tạo) / Nhờ phương thức', minnaLessons: [] },
      { particle: 'に対して', roleVi: 'Đối với / Trái ngược với', minnaLessons: [] },
      { particle: 'にとって', roleVi: 'Đối với (đứng trên lập trường đánh giá)', minnaLessons: [] },
      { particle: 'として', roleVi: 'Với tư cách là', minnaLessons: [] },
      { particle: 'に関して', roleVi: 'Liên quan đến (trang trọng)', minnaLessons: [] },
      { particle: 'に比べて', roleVi: 'So với', minnaLessons: [] }
    ]
  };

  const CONTRAST_PAIRS = [
    {
      id: 'wa-ga',
      pair: 'は vs が',
      level: 'N5',
      summaryVi: 'は đánh dấu chủ đề đã biết hoặc tương phản; が đánh dấu chủ ngữ mới, từ nghi vấn, hoặc đối tượng của tính từ/động từ trạng thái (好き, わかる, ある/いる).',
      tips: [
        'Từ để hỏi ở vị trí chủ ngữ (誰が・何が・どれが) luôn dùng が.',
        'Thông tin mới trả lời cho câu hỏi ai/cái gì dùng が; giới thiệu chủ đề chung dùng は.',
        'Sở thích/năng lực/tồn tại (好き・上手・ある・いる) dùng が cho đối tượng.'
      ]
    },
    {
      id: 'ni-de',
      pair: 'に vs で',
      level: 'N5',
      summaryVi: 'に chỉ vị trí tồn tại (いる・ある・住む) hoặc điểm đến; で chỉ địa điểm diễn ra hành động.',
      tips: [
        'Tồn tại tĩnh (駅に本屋があります) -> に.',
        'Hành động xảy ra tại nơi đó (図書館で勉強します) -> で.',
        'Phương tiện/công cụ (バスで・日本語で) -> で.'
      ]
    },
    {
      id: 'ni-he',
      pair: 'に vs へ',
      level: 'N5',
      summaryVi: 'Cả hai đi với động từ di chuyển (行く・来る・帰る); に nhấn mạnh điểm đến hoặc mục đích (見に行く), còn へ nhấn mạnh hướng đi và mang sắc thái hướng về.',
      tips: [
        'Đi làm gì (買い物に行く) bắt buộc dùng に trước động từ di chuyển, không dùng へ.',
        'Nhấn mạnh đích cố định/nhận thư gửi cho ai (先生に手紙を書く) -> に; chỉ phương hướng (日本へ行く) -> へ/に tùy ngữ cảnh.'
      ]
    },
    {
      id: 'wo-ga',
      pair: 'を vs が',
      level: 'N5',
      summaryVi: 'を đi với ngoại động từ tác động lên tân ngữ; が đi với tự động từ, tính từ cảm xúc/năng lực, hoặc thể khả năng.',
      tips: [
        'Ngoại động từ (ドアを開ける・本を読む) -> を.',
        'Tự động từ (ドアが開く・雨が降る) -> が.',
        'Thể khả năng/tính từ thích-ghét (日本語が話せる・音楽が好き) -> が.'
      ]
    },
    {
      id: 'to-ya',
      pair: 'と vs や',
      level: 'N5',
      summaryVi: 'と liệt kê đầy đủ toàn bộ danh sách; や liệt kê tiêu biểu (thường đi với など).',
      tips: [
        'Chỉ có đúng 2 món A và B -> AとB.',
        'Ví dụ A, B và còn những thứ khác (AやBなど) -> や.'
      ]
    },
    {
      id: 'kara-node',
      pair: 'から vs ので',
      level: 'N4',
      summaryVi: 'から diễn tả lý do mang tính chủ quan hoặc mệnh lệnh/ý chí; ので diễn tả nguyên nhân khách quan, lịch sự, mềm mại hơn.',
      tips: [
        'Câu mệnh lệnh, rủ rê mạnh, ý chí cá nhân (危ないから気をつけろ) -> から.',
        'Xin phép/giải thích lý do lịch sự với cấp trên, khách hàng -> ので.'
      ]
    },
    {
      id: 'made-madeni',
      pair: 'まで vs までに',
      level: 'N4',
      summaryVi: 'まで là hành động kéo dài liên tục cho tới mốc thời gian; までに là hạn chót (deadline) cho hành động xảy ra một lần trước mốc đó.',
      tips: [
        'Hành động liên tục (5時まで働く・5時まで寝る) -> まで.',
        'Hành động hoàn tất đúng hạn (5時までにレポートを出す) -> までに.'
      ]
    },
    {
      id: 'dake-shika',
      pair: 'だけ vs しか',
      level: 'N4',
      summaryVi: 'だけ dùng với câu khẳng định (hoặc phủ định trung tính); しか bắt buộc đi kèm động từ phủ định để nhấn mạnh sự ít ỏi ("chỉ vỏn vẹn...").',
      tips: [
        'Động từ khẳng định (1時間だけ寝ました) -> だけ.',
        'Động từ phủ định nhấn mạnh ít (千円しかありません) -> しか.'
      ]
    }
  ];

  // Official JLPT timing and 180-point scoring scale reference (Section minimums + total pass mark)
  const MOCK_BLUEPRINTS = {
    N5: {
      level: 'N5',
      officialTotalMinutes: 90,
      officialSections: [
        { id: 'vocabulary', label: 'Từ vựng (文字・語彙)', minutes: 20, types: ['V01', 'V02', 'V04', 'V05'], targetCount: 8 },
        { id: 'grammar', label: 'Ngữ pháp (文法)', minutes: 25, types: ['G01', 'G02', 'G03'], targetCount: 8 },
        { id: 'reading', label: 'Đọc hiểu (読解)', minutes: 20, types: ['R01', 'R02', 'R06'], targetCount: 4 },
        { id: 'listening', label: 'Nghe hiểu (聴解)', minutes: 25, types: ['L01', 'L02', 'L04', 'L05'], targetCount: 6 }
      ],
      passMarkTotal: 80,
      maxScore: 180,
      sectionWeights: { languageKnowledge: 120, listening: 60 },
      sectionMinimums: { languageKnowledge: 38, listening: 19 }
    },
    N4: {
      level: 'N4',
      officialTotalMinutes: 115,
      officialSections: [
        { id: 'vocabulary', label: 'Từ vựng (文字・語彙)', minutes: 25, types: ['V01', 'V02', 'V04', 'V05', 'V06'], targetCount: 8 },
        { id: 'grammar', label: 'Ngữ pháp (文法)', minutes: 30, types: ['G01', 'G02', 'G03'], targetCount: 8 },
        { id: 'reading', label: 'Đọc hiểu (読解)', minutes: 30, types: ['R01', 'R02', 'R06'], targetCount: 4 },
        { id: 'listening', label: 'Nghe hiểu (聴解)', minutes: 30, types: ['L01', 'L02', 'L04', 'L05'], targetCount: 6 }
      ],
      passMarkTotal: 90,
      maxScore: 180,
      sectionWeights: { languageKnowledge: 120, listening: 60 },
      sectionMinimums: { languageKnowledge: 38, listening: 19 }
    },
    N3: {
      level: 'N3',
      officialTotalMinutes: 140,
      officialSections: [
        { id: 'vocabulary', label: 'Từ vựng (文字・語彙)', minutes: 30, types: ['V01', 'V02', 'V04', 'V05', 'V06'], targetCount: 8 },
        { id: 'grammar', label: 'Ngữ pháp (文法)', minutes: 35, types: ['G01', 'G02', 'G03'], targetCount: 8 },
        { id: 'reading', label: 'Đọc hiểu (読解)', minutes: 35, types: ['R01', 'R02', 'R03', 'R05', 'R06'], targetCount: 5 },
        { id: 'listening', label: 'Nghe hiểu (聴解)', minutes: 40, types: ['L01', 'L02', 'L03', 'L05'], targetCount: 6 }
      ],
      passMarkTotal: 95,
      maxScore: 180,
      sectionWeights: { languageKnowledge: 60, reading: 60, listening: 60 },
      sectionMinimums: { languageKnowledge: 19, reading: 19, listening: 19 }
    },
    N2: {
      level: 'N2',
      officialTotalMinutes: 155,
      officialSections: [
        { id: 'vocabulary', label: 'Từ vựng (文字・語彙)', minutes: 30, types: ['V01', 'V02', 'V03', 'V04', 'V05', 'V06'], targetCount: 8 },
        { id: 'grammar', label: 'Ngữ pháp (文法)', minutes: 35, types: ['G01', 'G02', 'G03'], targetCount: 8 },
        { id: 'reading', label: 'Đọc hiểu (読解)', minutes: 40, types: ['R01', 'R02', 'R03', 'R04', 'R05', 'R06'], targetCount: 6 },
        { id: 'listening', label: 'Nghe hiểu (聴解)', minutes: 50, types: ['L01', 'L02', 'L03', 'L05', 'L06'], targetCount: 6 }
      ],
      passMarkTotal: 90,
      maxScore: 180,
      sectionWeights: { languageKnowledge: 60, reading: 60, listening: 60 },
      sectionMinimums: { languageKnowledge: 19, reading: 19, listening: 19 }
    },
    N1: {
      level: 'N1',
      officialTotalMinutes: 170,
      officialSections: [
        { id: 'vocabulary', label: 'Từ vựng (文字・語彙)', minutes: 30, types: ['V01', 'V04', 'V05', 'V06'], targetCount: 8 },
        { id: 'grammar', label: 'Ngữ pháp (文法)', minutes: 35, types: ['G01', 'G02', 'G03'], targetCount: 8 },
        { id: 'reading', label: 'Đọc hiểu (読解)', minutes: 45, types: ['R01', 'R02', 'R03', 'R04', 'R05', 'R06'], targetCount: 6 },
        { id: 'listening', label: 'Nghe hiểu (聴解)', minutes: 60, types: ['L01', 'L02', 'L03', 'L05', 'L06'], targetCount: 6 }
      ],
      passMarkTotal: 100,
      maxScore: 180,
      sectionWeights: { languageKnowledge: 60, reading: 60, listening: 60 },
      sectionMinimums: { languageKnowledge: 19, reading: 19, listening: 19 }
    }
  };

  function allTypeCodes() {
    return {
      ...VOCAB_TYPES,
      ...GRAMMAR_TYPES,
      ...PARTICLE_TYPES,
      ...READING_TYPES,
      ...LISTENING_TYPES
    };
  }

  function norm(s) {
    return String(s ?? '').normalize('NFKC').trim().toLocaleLowerCase();
  }

  function extractPassageText(passage) {
    if (!passage) return '';
    const chunks = [];
    const collectSentences = (list) => {
      if (!Array.isArray(list)) return;
      for (const s of list) {
        if (typeof s.text === 'string') chunks.push(s.text);
        if (Array.isArray(s.segments)) {
          chunks.push(s.segments.map(seg => seg.text || '').join(''));
        }
      }
    };
    collectSentences(passage.sentences);
    if (Array.isArray(passage.documents)) {
      for (const doc of passage.documents) {
        if (doc.title) chunks.push(doc.title);
        collectSentences(doc.sentences);
      }
    }
    return chunks.join('\n');
  }

  function collectSentenceIds(passage) {
    const ids = new Set();
    if (!passage) return ids;
    (passage.sentences || []).forEach(s => s?.id && ids.add(s.id));
    (passage.documents || []).forEach(doc => (doc.sentences || []).forEach(s => s?.id && ids.add(s.id)));
    return ids;
  }

  function validateQuestion(q, context = {}) {
    const errors = [];
    const warnings = [];
    const passagesById = context.passagesById || new Map();
    const audiosById = context.audiosById || new Map();

    if (!q || typeof q !== 'object') {
      return { valid: false, errors: ['Câu hỏi không phải đối tượng hợp lệ.'], warnings };
    }

    if (!q.id || typeof q.id !== 'string' || !q.id.trim()) errors.push('Thiếu id câu hỏi.');
    if (!['vocabulary', 'grammar', 'particle', 'reading', 'listening'].includes(q.module)) {
      errors.push(`Module không hợp lệ: ${q.module}`);
    }
    if (!JLPT_LEVELS.includes(q.jlptLevel)) {
      errors.push(`JLPT level không hợp lệ: ${q.jlptLevel}`);
    }
    if (!q.questionType || !allTypeCodes()[q.questionType]) {
      errors.push(`Question Type không hợp lệ: ${q.questionType}`);
    }
    if (!q.prompt || typeof q.prompt !== 'string' || !q.prompt.trim()) {
      errors.push('Thiếu nội dung câu hỏi (prompt).');
    }
    if (!q.explanation || typeof q.explanation !== 'string' || !q.explanation.trim()) {
      errors.push('Thiếu giải thích đáp án (explanation).');
    }
    if (!Array.isArray(q.skillTags) || q.skillTags.length === 0) {
      errors.push('Thiếu skillTags.');
    }

    // Moderation rule for AI-generated questions
    const status = q.status || 'published';
    if (!['published', 'draft', 'pending_review', 'archived'].includes(status)) {
      errors.push(`Trạng thái xuất bản không hợp lệ: ${status}`);
    }
    if (q.source === 'ai_generated' && status === 'published' && (!q.reviewedBy || !q.reviewedAt)) {
      errors.push('Câu hỏi do AI tạo không thể xuất bản nếu chưa qua kiểm duyệt (thiếu reviewedBy/reviewedAt).');
    }

    // Vocabulary rules
    if (q.module === 'vocabulary') {
      const rule = VOCAB_TYPES[q.questionType];
      if (!rule) {
        errors.push(`Vocabulary không hỗ trợ dạng ${q.questionType}.`);
      } else if (!rule.levels.includes(q.jlptLevel)) {
        errors.push(`Dạng ${q.questionType} (${rule.name}) chỉ áp dụng cho ${rule.levels.join(', ')}, không hợp lệ với ${q.jlptLevel}.`);
      }
      if (!Array.isArray(q.relatedVocab) || q.relatedVocab.length === 0) {
        errors.push('Câu hỏi Vocabulary phải có relatedVocab.');
      }
    }

    // Grammar rules
    if (q.module === 'grammar') {
      const rule = GRAMMAR_TYPES[q.questionType];
      if (!rule) {
        errors.push(`Grammar không hỗ trợ dạng ${q.questionType}.`);
      } else if (!rule.levels.includes(q.jlptLevel)) {
        warnings.push(`Dạng ${q.questionType} thường dùng cho ${rule.levels.join(', ')}.`);
      }
      if (q.questionType === 'G02') {
        if (!Array.isArray(q.compositionParts) || q.compositionParts.length !== 4) {
          errors.push('Dạng G02 (Sentence Composition ★) phải có đúng 4 mảnh compositionParts.');
        } else if (typeof q.starSlot !== 'number' || q.starSlot < 0 || q.starSlot > 3) {
          errors.push('Dạng G02 phải có starSlot từ 0 đến 3.');
        }
      }
      if (q.questionType === 'G03' && q.passageId && !passagesById.has(q.passageId)) {
        errors.push(`G03 tham chiếu passageId không tồn tại: ${q.passageId}`);
      }
    }

    // Answer & options validation
    const interaction = q.interaction || 'single_choice';
    if (interaction === 'single_choice') {
      if (!Array.isArray(q.options) || q.options.length < 3) {
        errors.push('Câu trắc nghiệm phải có ít nhất 3 lựa chọn.');
      } else {
        const normalizedOpts = q.options.map(norm);
        if (new Set(normalizedOpts).size !== normalizedOpts.length) {
          errors.push('Các lựa chọn (options) bị trùng lặp.');
        }
        if (q.answer === undefined || q.answer === null || String(q.answer).trim() === '') {
          errors.push('Thiếu đáp án đúng (answer).');
        } else {
          const matchCount = normalizedOpts.filter(o => o === norm(q.answer)).length;
          if (matchCount !== 1) {
            errors.push(`Đáp án đúng "${q.answer}" phải xuất hiện đúng 1 lần trong options (hiện thấy ${matchCount}).`);
          }
        }
        // Check that no distractor is listed in acceptedAnswers
        if (Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length > 1) {
          const acceptedSet = new Set(q.acceptedAnswers.map(norm));
          const colliding = q.options.filter(opt => norm(opt) !== norm(q.answer) && acceptedSet.has(norm(opt)));
          if (colliding.length > 0) {
            errors.push(`Câu chọn 1 đáp án nhưng có nhiều lựa chọn đều đúng: ${colliding.join(', ')}. Cần thêm ngữ cảnh loại trừ hoặc chuyển sang multi_select.`);
          }
        }
      }
    } else if (interaction === 'multi_blank') {
      if (!Array.isArray(q.blanks) || q.blanks.length < 2) {
        errors.push('Dạng điền nhiều trợ từ (multi_blank) phải có ít nhất 2 chỗ trống (blanks).');
      } else {
        q.blanks.forEach((b, idx) => {
          if (!Array.isArray(b.options) || b.options.length < 2) errors.push(`Chỗ trống #${idx + 1} thiếu options.`);
          if (!b.answer || !(b.options || []).some(o => norm(o) === norm(b.answer))) {
            errors.push(`Đáp án của chỗ trống #${idx + 1} không nằm trong options.`);
          }
        });
      }
    } else if (interaction === 'multi_select') {
      if (!Array.isArray(q.options) || q.options.length < 3) errors.push('Câu multi_select phải có ít nhất 3 options.');
      if (!Array.isArray(q.acceptedAnswers) || q.acceptedAnswers.length < 1) errors.push('Câu multi_select phải có acceptedAnswers.');
    } else if (interaction === 'tile_order') {
      if (!Array.isArray(q.tiles) || q.tiles.length < 3) errors.push('Dạng sắp xếp câu phải có ít nhất 3 mảnh (tiles).');
      if (!Array.isArray(q.correctOrder) || q.correctOrder.length !== (q.tiles || []).length) {
        errors.push('correctOrder phải khớp số lượng tiles.');
      }
    } else if (interaction === 'error_spot') {
      if (!Array.isArray(q.segments) || q.segments.length < 2) errors.push('Dạng tìm lỗi phải có segments.');
      if (typeof q.errorSegmentIndex !== 'number' || q.errorSegmentIndex < 0 || q.errorSegmentIndex >= (q.segments || []).length) {
        errors.push('errorSegmentIndex không hợp lệ.');
      }
      if (!q.correction) errors.push('Dạng tìm lỗi phải có correction.');
    }

    // Particle ambiguity guard (applies to particle module & G04)
    if (q.module === 'particle' || q.questionType === 'G04') {
      if (q.module === 'particle' && !PARTICLE_TYPES[q.questionType]) {
        errors.push(`Particle module không hỗ trợ dạng ${q.questionType}.`);
      }
      if (!q.particleFocus && !q.contrastPair && q.questionType !== 'P02' && q.questionType !== 'P06') {
        warnings.push('Nên gắn particleFocus hoặc contrastPair để theo dõi năng lực trợ từ.');
      }
      if (interaction === 'single_choice' && Array.isArray(q.ambiguousOptions) && q.ambiguousOptions.length > 0 && !q.disambiguatingContext) {
        errors.push('Phát hiện lựa chọn trợ từ gây mơ hồ nhưng chưa bổ sung disambiguatingContext.');
      }
      if (q.questionType === 'P07' && q.passageId && !passagesById.has(q.passageId)) {
        errors.push(`P07 tham chiếu passageId không tồn tại: ${q.passageId}`);
      }
    }

    // Reading rules
    if (q.module === 'reading') {
      if (!READING_TYPES[q.questionType]) {
        errors.push(`Reading không hỗ trợ dạng ${q.questionType}.`);
      }
      if (!q.passageId) {
        errors.push('Câu hỏi Reading bắt buộc phải liên kết passageId.');
      } else if (!passagesById.has(q.passageId)) {
        errors.push(`Không tìm thấy Passage: ${q.passageId}`);
      } else {
        const passage = passagesById.get(q.passageId);
        const sentenceIds = collectSentenceIds(passage);
        const fullText = extractPassageText(passage);
        if (!Array.isArray(q.evidenceSentenceIds) || q.evidenceSentenceIds.length === 0) {
          errors.push('Câu hỏi Reading phải chỉ định evidenceSentenceIds chứa bằng chứng trong bài đọc.');
        } else {
          for (const sid of q.evidenceSentenceIds) {
            if (!sentenceIds.has(sid)) {
              errors.push(`evidenceSentenceIds "${sid}" không tồn tại trong Passage ${q.passageId}.`);
            }
          }
        }
        if (q.evidenceQuote && !fullText.includes(q.evidenceQuote)) {
          errors.push(`evidenceQuote "${q.evidenceQuote}" không xuất hiện nguyên văn trong Passage ${q.passageId}.`);
        }
      }
    }

    // Listening rules
    if (q.module === 'listening') {
      if (!LISTENING_TYPES[q.questionType]) {
        errors.push(`Listening không hỗ trợ dạng ${q.questionType}.`);
      }
      if (!q.audioId) {
        errors.push('Câu hỏi Listening bắt buộc phải liên kết audioId.');
      } else if (!audiosById.has(q.audioId)) {
        errors.push(`Không tìm thấy Audio: ${q.audioId}`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  function validateBank(bank) {
    const passages = bank?.passages || [];
    const audios = bank?.audios || [];
    const questions = bank?.questions || [];
    const passagesById = new Map(passages.map(p => [p.id, p]));
    const audiosById = new Map(audios.map(a => [a.id, a]));

    const seenIds = new Set();
    const results = questions.map(q => {
      const res = validateQuestion(q, { passagesById, audiosById });
      if (q?.id) {
        if (seenIds.has(q.id)) res.errors.push(`Trùng lặp question id: ${q.id}`);
        seenIds.add(q.id);
      }
      res.valid = res.errors.length === 0;
      return { id: q?.id, module: q?.module, questionType: q?.questionType, jlptLevel: q?.jlptLevel, ...res };
    });

    const passageErrors = [];
    passages.forEach(p => {
      if (!p.id) passageErrors.push('Passage thiếu id.');
      const hasSentences = Array.isArray(p.sentences) && p.sentences.length > 0;
      const hasDocs = Array.isArray(p.documents) && p.documents.length > 0;
      if (!hasSentences && !hasDocs) passageErrors.push(`Passage ${p.id} không có nội dung sentences hoặc documents.`);
    });

    const audioErrors = [];
    audios.forEach(a => {
      if (!a.id) audioErrors.push('Audio thiếu id.');
      if (!a.audioUrl && (!Array.isArray(a.lines) || a.lines.length === 0)) {
        audioErrors.push(`Audio ${a.id} cần có audioUrl hoặc lines hội thoại.`);
      }
    });

    const invalid = results.filter(r => !r.valid);
    return {
      totalQuestions: questions.length,
      totalPassages: passages.length,
      totalAudios: audios.length,
      validCount: results.length - invalid.length,
      invalidCount: invalid.length,
      passageErrors,
      audioErrors,
      invalidItems: invalid,
      warningItems: results.filter(r => r.warnings.length > 0),
      isClean: invalid.length === 0 && passageErrors.length === 0 && audioErrors.length === 0
    };
  }

  return {
    JLPT_LEVELS,
    VOCAB_TYPES,
    GRAMMAR_TYPES,
    PARTICLE_TYPES,
    READING_TYPES,
    LISTENING_TYPES,
    PARTICLE_KNOWLEDGE_GROUPS,
    CONTRAST_PAIRS,
    MOCK_BLUEPRINTS,
    allTypeCodes,
    extractPassageText,
    collectSentenceIds,
    validateQuestion,
    validateBank
  };
}));
