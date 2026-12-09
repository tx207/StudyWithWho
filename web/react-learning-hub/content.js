/* Nội dung học tập ReactHub. Không cần build step: dữ liệu được render bởi app.js. */
const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const P = (s) => `<p>${s}</p>`;
const H2 = (s) => `<h2>${s}</h2>`;
const H3 = (s) => `<h3>${s}</h3>`;
const UL = (items, cls='') => `<ul class="${cls}">${items.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const OL = (items, cls='') => `<ol class="${cls}">${items.map(x=>`<li>${x}</li>`).join('')}</ol>`;
const CALL = (title, body, type='') => `<div class="callout ${type}"><strong>${title}</strong><br>${body}</div>`;
const CODE = (label, src) => `<div class="code-block"><div class="code-head"><span><span class="code-dots">● ● ●</span> &nbsp; ${label}</span><button class="copy-code" type="button">Sao chép</button></div><pre><code>${esc(src)}</code></pre></div>`;
const TABLE = (headers, rows) => `<table class="info-table"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const COMPARE = (aTitle,aBody,bTitle,bBody) => `<div class="compare-grid"><div class="compare-card"><h4>${aTitle}</h4><p>${aBody}</p></div><div class="compare-card"><h4>${bTitle}</h4><p>${bBody}</p></div></div>`;
const QUIZ = (question, options, answer, explanation) => `<div class="quiz-card" data-quiz-answer="${answer}" data-quiz-explanation="${esc(explanation)}"><div class="quiz-label">CHECK YOUR UNDERSTANDING</div><h3>${question}</h3><div class="quiz-options">${options.map((o,i)=>`<button class="quiz-option" type="button" data-option="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join('')}</div><div class="quiz-feedback" aria-live="polite"></div></div>`;
const RES = (items) => `<div class="resource-list"><h3>Tài liệu tham khảo</h3><ul>${items.map(([label,url])=>`<li><a href="${url}" target="_blank" rel="noreferrer">${label} ↗</a></li>`).join('')}</ul></div>`;
const checklist = (items) => UL(items,'checklist');

const LESSONS = [
  {
    id:'start', group:'BẮT ĐẦU', number:'00', title:'Tổng quan & cách học React', short:'Hiểu React là gì, học theo lộ trình nào và tiêu chí hoàn thành.', category:'BẮT ĐẦU', duration:'8 phút đọc',
    intro:'React là thư viện JavaScript để xây dựng giao diện từ những thành phần có thể tái sử dụng. Hãy học cách tư duy theo component và luồng dữ liệu trước khi học các thư viện bổ trợ.',
    content:()=>[
      H2('React giải quyết vấn đề gì?'),
      P('Trong ứng dụng giao diện, dữ liệu thay đổi liên tục: người dùng nhập biểu mẫu, lọc danh sách, chuyển tab, đăng nhập hoặc cập nhật giỏ hàng. Nếu tự thao tác DOM cho từng thay đổi, logic cập nhật giao diện rất dễ phân tán và khó kiểm soát.'),
      P('React cho phép mô tả <strong>UI nên trông như thế nào tại một thời điểm</strong> dựa trên props và state. Khi dữ liệu thay đổi, React tính toán và cập nhật phần giao diện cần thiết.'),
      COMPARE('Tư duy thao tác','Tìm một phần tử DOM rồi sửa text, class hoặc node theo từng sự kiện.','Tư duy khai báo','Mô tả giao diện từ dữ liệu hiện tại; React quản lý quá trình cập nhật.'),
      H2('React không phải là tất cả'),
      P('React tập trung vào lớp giao diện. Một ứng dụng hoàn chỉnh còn cần giải pháp cho điều hướng, truy xuất dữ liệu, xác thực, kiểm thử và triển khai. Bạn có thể kết hợp React với thư viện chuyên biệt hoặc chọn framework tích hợp nhiều phần đó.'),
      CALL('Nguyên tắc chọn công cụ','Học React core trước. Khi hiểu component, state và luồng dữ liệu, hãy học router, server state, framework hoặc UI library theo nhu cầu dự án.'),
      H2('Lộ trình học được chia thành 5 chặng'),
      OL(['<strong>Nền tảng:</strong> HTML, CSS, JavaScript hiện đại, npm và Git.','<strong>React core:</strong> JSX, component, props, render, state và Hooks.','<strong>Ứng dụng:</strong> form, API, routing, xử lý lỗi và quản lý state.','<strong>Chất lượng:</strong> TypeScript, testing, accessibility, performance và kiến trúc.','<strong>UI chuyên nghiệp:</strong> design rules, design system và Material UI.'],'step-list'),
      H2('Cách học hiệu quả'),
      checklist(['Đọc khái niệm và tự diễn đạt lại bằng lời của bạn.','Gõ lại ví dụ, không chỉ sao chép. Thay đổi dữ liệu và quan sát kết quả.','Sau mỗi chương, tạo một ví dụ nhỏ có thể chạy được.','Dùng Git để lưu các mốc học tập và ghi lại lỗi đã gặp.','Làm dự án tổng hợp ở cuối lộ trình.']),
      H2('Điều kiện đầu ra'),
      P('Bạn sẵn sàng làm dự án React khi có thể chia UI thành component, giải thích dữ liệu đi từ cha xuống con, chọn đúng nơi đặt state, xử lý loading/error/empty state, viết form có kiểm soát và biết cách kiểm thử hành vi chính.'),
      RES([['React – Quick Start','https://react.dev/learn'],['React – Thinking in React','https://react.dev/learn/thinking-in-react'],['MDN – JavaScript Guide','https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide']])
    ].join('')
  },
  {
    id:'foundation', group:'BẮT ĐẦU', number:'01', title:'Nền tảng cần có trước React', short:'HTML ngữ nghĩa, CSS layout và JavaScript hiện đại.', category:'NỀN TẢNG', duration:'15 phút đọc',
    intro:'React không thay thế HTML, CSS hay JavaScript. Đây là các lớp kiến thức mà bạn sẽ sử dụng mỗi ngày khi làm frontend.',
    content:()=>[
      H2('HTML: cấu trúc và ngữ nghĩa'),
      P('Hãy sử dụng phần tử HTML đúng ý nghĩa: <code class="inline-code">header</code>, <code class="inline-code">nav</code>, <code class="inline-code">main</code>, <code class="inline-code">section</code>, <code class="inline-code">article</code>, <code class="inline-code">button</code>, <code class="inline-code">form</code>. Semantic HTML giúp trình đọc màn hình, công cụ tìm kiếm và người bảo trì hiểu cấu trúc trang.'),
      H2('CSS: layout, responsive và cascade'),
      UL(['Box model: content, padding, border, margin; dùng <code class="inline-code">box-sizing: border-box</code>.','Flexbox: bố trí một chiều; Grid: bố trí theo hàng và cột.','Responsive: media queries, fluid sizing, container và breakpoint.','Hiểu specificity, inheritance, pseudo-class và CSS variables.']),
      CODE('CSS · responsive card',`* { box-sizing: border-box; }\n\n.cards {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 1rem;\n}\n\n@media (max-width: 800px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n\n@media (max-width: 520px) {\n  .cards { grid-template-columns: 1fr; }\n}`),
      H2('JavaScript hiện đại cần nắm'),
      TABLE(['Chủ điểm','Cần hiểu vì sao quan trọng'],[
        ['let / const, scope','Tránh khai báo biến khó kiểm soát và hiểu phạm vi biến.'],['Arrow function, callback','Viết hàm xử lý sự kiện, truyền hàm qua props.'],['Destructuring, spread','Đọc props, tạo object/array mới khi cập nhật state.'],['map, filter, find, reduce','Biến đổi dữ liệu để render danh sách.'],['Modules: import/export','Chia component và logic thành nhiều file.'],['Promise, async/await','Làm việc với API và tác vụ bất đồng bộ.'],['Closure, event loop','Hiểu callback, state snapshot và stale closure.']]),
      H3('Ví dụ: biến đổi dữ liệu không mutate'),
      CODE('JavaScript',`const products = [\n  { id: 1, name: 'Keyboard', active: true },\n  { id: 2, name: 'Mouse', active: false },\n];\n\nconst visibleProducts = products\n  .filter((product) => product.active)\n  .map((product) => product.name);\n\n// ['Keyboard']`),
      H2('Git và npm'),
      P('Bạn cần biết commit, branch, merge và đọc diff. Với npm, hiểu package.json, dependency, script và lockfile. Không chỉnh sửa node_modules trực tiếp; thay đổi dependency bằng package manager.'),
      CALL('Tự kiểm tra trước khi học tiếp','Bạn có thể viết một hàm lọc mảng object, dùng destructuring/spread để tạo object mới, gọi một API bằng async/await và tạo layout responsive bằng CSS chưa? Nếu chưa, hãy luyện trước.' ,'tip'),
      RES([['MDN HTML','https://developer.mozilla.org/en-US/docs/Web/HTML'],['MDN CSS','https://developer.mozilla.org/en-US/docs/Web/CSS'],['JavaScript Guide','https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide']])
    ].join('')
  },
  {
    id:'environment', group:'REACT CORE', number:'02', title:'Thiết lập môi trường & cấu trúc dự án', short:'Node.js, npm, Vite, entry point và cấu trúc thư mục.', category:'REACT CORE', duration:'12 phút đọc',
    intro:'Một môi trường gọn và có thể tái tạo giúp bạn tập trung vào React thay vì xử lý vấn đề cấu hình.',
    content:()=>[
      H2('Công cụ cơ bản'),
      UL(['Node.js bản LTS phù hợp với công cụ bạn chọn.','npm, pnpm hoặc yarn để quản lý package (chọn một và nhất quán).','VS Code hoặc editor tương đương, trình duyệt có DevTools.','Git để quản lý lịch sử thay đổi.']),
      H2('Tạo dự án React với Vite'),
      CODE('Terminal',`npm create vite@latest my-react-app -- --template react\ncd my-react-app\nnpm install\nnpm run dev`),
      P('Vite cung cấp dev server nhanh và quy trình build cho ứng dụng frontend. Trong dự án thực tế, kiểm tra hướng dẫn Vite và phiên bản Node.js được hỗ trợ trước khi cài.'),
      H2('Các file bạn cần nhận diện'),
      TABLE(['File / thư mục','Vai trò'],[
        ['index.html','HTML document gốc; chứa phần tử mount và metadata.'],['src/main.jsx','Entry point; tạo React root và render App.'],['src/App.jsx','Component gốc của ứng dụng.'],['src/assets/','Ảnh, font hoặc tài nguyên được import.'],['package.json','Scripts và danh sách package.'],['package-lock.json','Khóa phiên bản dependency để cài đặt nhất quán.']]),
      CODE('src/main.jsx',`import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App.jsx';\nimport './index.css';\n\ncreateRoot(document.getElementById('root')).render(\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>\n);`),
      CODE('src/App.jsx',`export default function App() {\n  return (\n    <main>\n      <h1>Xin chào React</h1>\n      <p>Ứng dụng đầu tiên của tôi.</p>\n    </main>\n  );\n}`),
      H2('Dev mode và production build'),
      P('Lệnh dev chạy máy chủ phát triển. Trước khi deploy, chạy build và preview theo scripts của dự án; kiểm tra console, asset path, route fallback và biến môi trường.'),
      CALL('Lưu ý về cách khởi tạo','Tài liệu React hiện khuyến nghị cân nhắc framework khi tạo ứng dụng mới đầy đủ tính năng. Vite phù hợp để học React core hoặc khi bạn chủ động muốn cấu hình SPA từ đầu.'),
      RES([['React – Creating a React App','https://react.dev/learn/creating-a-react-app'],['Vite – Getting Started','https://vite.dev/guide/'],['React – Installation','https://react.dev/learn/installation']])
    ].join('')
  },
  {
    id:'jsx', group:'REACT CORE', number:'03', title:'JSX & cách React render UI', short:'JSX, biểu thức JavaScript, fragment và quy tắc viết markup.', category:'REACT CORE', duration:'14 phút đọc',
    intro:'JSX là cú pháp mở rộng cho JavaScript giúp mô tả cấu trúc giao diện ngay trong component. JSX trông giống HTML nhưng tuân theo quy tắc riêng.',
    content:()=>[
      H2('JSX là gì?'),
      P('JSX cho phép viết markup trong JavaScript. Một component thường trả về một biểu thức JSX. JSX được biên dịch thành các lời gọi tạo phần tử mà React có thể xử lý.'),
      CODE('JSX',`const name = 'Lan';\n\nexport default function Greeting() {\n  return (\n    <section className="greeting">\n      <h1>Xin chào, {name}!</h1>\n      <p>Chào mừng bạn đến với React.</p>\n    </section>\n  );\n}`),
      H2('Quy tắc JSX cần nhớ'),
      UL(['Mỗi component trả về một cây JSX có một phần tử gốc; có thể dùng Fragment <code class="inline-code">&lt;&gt;...&lt;/&gt;</code>.','Đóng mọi tag; tag rỗng phải viết dạng tự đóng, ví dụ <code class="inline-code">&lt;img /&gt;</code>.','Dùng <code class="inline-code">className</code> thay cho <code class="inline-code">class</code>; dùng <code class="inline-code">htmlFor</code> cho label.','Tên component viết hoa chữ cái đầu; tên thẻ HTML viết thường.','Chèn biểu thức JavaScript bằng cặp ngoặc nhọn <code class="inline-code">{ }</code>.','Thuộc tính event dùng camelCase, ví dụ <code class="inline-code">onClick</code>.']),
      H3('Biểu thức JavaScript và attribute'),
      CODE('JSX',`function Avatar({ user }) {\n  const imageUrl = user.avatarUrl;\n\n  return (\n    <>\n      <h2>{user.name}</h2>\n      <img src={imageUrl} alt={\`Ảnh đại diện của \${user.name}\`} />\n    </>\n  );\n}`),
      H2('Render không phải là thao tác DOM thủ công'),
      P('Bạn không tìm element rồi sửa trực tiếp text trong quá trình render. Hãy cập nhật dữ liệu/state; React sẽ đồng bộ giao diện. Tránh side effect trong thân component vì render có thể chạy nhiều lần.'),
      CALL('Ghi nhớ','JSX là biểu thức. Không đặt câu lệnh if trực tiếp bên trong ngoặc nhọn; hãy dùng biến, toán tử ba ngôi, && hoặc tính toán trước return.','tip'),
      QUIZ('Trong JSX, thuộc tính nào thường dùng để gán CSS class?',['class','className','cssClass','styleClass'],1,'React sử dụng className trong JSX để tương ứng với thuộc tính class của HTML.'),
      RES([['React – Writing Markup with JSX','https://react.dev/learn/writing-markup-with-jsx'],['React – JavaScript in JSX with Curly Braces','https://react.dev/learn/javascript-in-jsx-with-curly-braces']])
    ].join('')
  },
  {
    id:'components', group:'REACT CORE', number:'04', title:'Components, Props & Composition', short:'Tách UI thành đơn vị nhỏ, truyền dữ liệu và ghép component.', category:'REACT CORE', duration:'16 phút đọc',
    intro:'Component là đơn vị xây dựng chính của React. Hãy chia giao diện theo trách nhiệm, khả năng tái sử dụng và ranh giới dữ liệu.',
    content:()=>[
      H2('Function component'),
      P('Component hiện đại thường là JavaScript function trả về JSX. Tên component viết hoa và được sử dụng trong JSX như một thẻ.'),
      CODE('ProfileCard.jsx',`function ProfileCard({ name, role, avatar }) {\n  return (\n    <article className="profile-card">\n      <img src={avatar} alt="" />\n      <h2>{name}</h2>\n      <p>{role}</p>\n    </article>\n  );\n}\n\nexport default ProfileCard;`),
      H2('Props là dữ liệu đầu vào'),
      P('Props được truyền từ component cha xuống component con. Component con nên xem props là dữ liệu chỉ đọc, không chỉnh sửa trực tiếp. Khi cần thay đổi dữ liệu, component sở hữu state sẽ truyền callback xuống.'),
      CODE('Parent.jsx',`const member = {\n  id: 'u-01',\n  name: 'Minh',\n  role: 'Frontend Developer',\n};\n\nfunction Team() {\n  return <ProfileCard {...member} avatar="/avatar.png" />;\n}`),
      H2('Composition tốt hơn một component quá lớn'),
      P('Composition nghĩa là ghép các component nhỏ thành cấu trúc lớn hơn. Dùng props như <code class="inline-code">children</code> để tạo component bọc có thể tái sử dụng.'),
      CODE('Card.jsx',`function Card({ title, children, footer }) {\n  return (\n    <section className="card">\n      <header><h2>{title}</h2></header>\n      <div className="card-content">{children}</div>\n      {footer && <footer>{footer}</footer>}\n    </section>\n  );\n}\n\n// Cách sử dụng\n<Card title="Thông tin" footer={<button>Lưu</button>}>\n  <p>Nội dung nằm trong children.</p>\n</Card>`),
      H2('Phân ranh giới component'),
      UL(['Tách khi một vùng UI có trách nhiệm rõ ràng hoặc có thể dùng lại.','Tách khi component quá nhiều trạng thái hoặc có nhiều nhánh điều kiện.','Không cần tạo component cho mọi thẻ HTML nhỏ nếu việc đó làm code khó đọc hơn.','Đặt component gần nơi sử dụng; nâng lên thư mục chung khi thực sự chia sẻ.']),
      CALL('Mẫu tư duy','Một component nên có một lý do chính để thay đổi. Nếu component xử lý quá nhiều nghiệp vụ không liên quan, hãy tách theo trách nhiệm.'),
      QUIZ('Props trong React nên được xem là gì?',['Biến có thể sửa trực tiếp ở component con','Dữ liệu đầu vào chỉ đọc','DOM element','Global state mặc định'],1,'Props là dữ liệu đầu vào; component không nên mutate props.'),
      RES([['React – Your First Component','https://react.dev/learn/your-first-component'],['React – Passing Props to a Component','https://react.dev/learn/passing-props-to-a-component'],['React – Passing JSX as Children','https://react.dev/learn/passing-jsx-as-children']])
    ].join('')
  },
  {
    id:'rendering', group:'REACT CORE', number:'05', title:'Conditional Rendering, Lists & Keys', short:'Hiển thị theo điều kiện, render mảng và chọn key ổn định.', category:'REACT CORE', duration:'13 phút đọc',
    intro:'Ứng dụng thực tế luôn có nhiều trạng thái giao diện và danh sách dữ liệu. Đây là kỹ năng cần thành thạo để tránh lỗi UI khó nhận ra.',
    content:()=>[
      H2('Render theo điều kiện'),
      P('Bạn có thể dùng if/else bên ngoài JSX, toán tử ba ngôi khi có hai nhánh hoặc toán tử && cho nội dung tùy chọn.'),
      CODE('Conditional.jsx',`function Status({ isLoading, error, user }) {\n  if (isLoading) return <p>Đang tải...</p>;\n  if (error) return <p role="alert">Có lỗi xảy ra.</p>;\n  if (!user) return <p>Chưa có dữ liệu.</p>;\n\n  return <h1>Xin chào {user.name}</h1>;\n}`),
      H2('Render danh sách bằng map'),
      CODE('List.jsx',`const tasks = [\n  { id: 't-1', title: 'Đọc JSX' },\n  { id: 't-2', title: 'Thực hành props' },\n];\n\nfunction TaskList() {\n  return (\n    <ul>\n      {tasks.map((task) => (\n        <li key={task.id}>{task.title}</li>\n      ))}\n    </ul>\n  );\n}`),
      H2('Vì sao key quan trọng?'),
      P('Key giúp React nhận diện phần tử nào được thêm, xóa hoặc di chuyển giữa các lần render. Key cần ổn định và duy nhất trong phạm vi các sibling cùng danh sách.'),
      TABLE(['Lựa chọn','Khuyến nghị'],[['ID từ dữ liệu','Tốt nhất khi duy nhất và ổn định.'],['Slug / mã nghiệp vụ','Có thể dùng nếu đảm bảo không trùng.'],['Index của mảng','Chỉ cân nhắc cho danh sách tĩnh không đổi thứ tự/thêm/xóa.'],['Math.random()','Không dùng: key đổi ở mỗi lần render.']]),
      CALL('Lỗi phổ biến','Không dùng index làm key cho danh sách có thể sắp xếp, lọc, thêm hoặc xóa. Điều đó có thể làm state nội bộ của item gắn nhầm phần tử.' ,'warning'),
      H2('Thiết kế đủ các trạng thái'),
      UL(['Loading: dữ liệu đang được tải.','Success: có dữ liệu để hiển thị.','Empty: tải thành công nhưng không có kết quả.','Error: thao tác thất bại; nêu rõ cách thử lại nếu có.']),
      QUIZ('Key trong danh sách nên có đặc tính nào?',['Ngẫu nhiên mỗi lần render','Ổn định và duy nhất trong nhóm sibling','Luôn bằng index','Giống nhau ở mọi item'],1,'React cần key ổn định để theo dõi đúng danh tính phần tử giữa các lần render.'),
      RES([['React – Rendering Lists','https://react.dev/learn/rendering-lists'],['React – Conditional Rendering','https://react.dev/learn/conditional-rendering']])
    ].join('')
  },
  {
    id:'state', group:'REACT CORE', number:'06', title:'Events, State & useState', short:'Xử lý sự kiện, cập nhật state bất biến và hiểu render snapshot.', category:'REACT CORE', duration:'18 phút đọc',
    intro:'State là dữ liệu có thể thay đổi theo thời gian và ảnh hưởng đến giao diện. Đây là phần cốt lõi của tư duy React.',
    content:()=>[
      H2('Xử lý event'),
      P('Truyền một function vào prop event như <code class="inline-code">onClick</code>, không gọi hàm ngay trong JSX nếu mục đích là đợi người dùng tương tác.'),
      CODE('Button.jsx',`function SaveButton() {\n  function handleSave() {\n    console.log('Đã lưu');\n  }\n\n  return <button onClick={handleSave}>Lưu</button>;\n}`),
      H2('useState'),
      CODE('Counter.jsx',`import { useState } from 'react';\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n\n  return (\n    <button onClick={() => setCount((current) => current + 1)}>\n      Đã bấm {count} lần\n    </button>\n  );\n}`),
      P('Setter yêu cầu React lên lịch render lại. Trong cùng một event, React có thể gom nhiều cập nhật. Functional updater hữu ích khi giá trị mới phụ thuộc vào giá trị trước đó.'),
      H2('State là snapshot của một lần render'),
      P('Đọc state trong một event handler sẽ cho bạn snapshot của lần render tạo ra handler đó. Gọi setter không làm biến state hiện tại thay đổi ngay trong chính đoạn code đang chạy.'),
      CODE('Functional updater',`setCount((current) => current + 1);\nsetCount((current) => current + 1);\nsetCount((current) => current + 1);\n// Tăng 3 lần theo hàng đợi cập nhật.`),
      H2('Không mutate object hoặc array'),
      CODE('Immutable update',`const [user, setUser] = useState({\n  name: 'An',\n  city: 'Hà Nội',\n});\n\nfunction changeCity() {\n  setUser((current) => ({\n    ...current,\n    city: 'Đà Nẵng',\n  }));\n}\n\nconst [items, setItems] = useState(['A', 'B']);\nsetItems((current) => [...current, 'C']);`),
      H2('Khi nào cần state?'),
      UL(['Thông tin thay đổi do tương tác: tab đang chọn, modal mở/đóng, bộ lọc.','Dữ liệu cần tồn tại qua các lần render.','Không lưu dữ liệu có thể tính trực tiếp từ props/state khác nếu không có lý do về hiệu năng.']),
      CALL('Tránh redundant state','Nếu fullName có thể tính từ firstName + lastName, hãy tính khi render thay vì lưu thêm một state dễ bị lệch dữ liệu.' ,'tip'),
      QUIZ('Khi cập nhật state dựa trên giá trị hiện tại, cách nào an toàn hơn?',['setCount(count + 1) ở mọi tình huống','setCount(current => current + 1)','count++','Gán trực tiếp count = count + 1'],1,'Functional updater nhận state trước đó từ hàng đợi cập nhật và tránh dùng snapshot cũ trong những trường hợp phù hợp.'),
      RES([['React – Adding Interactivity','https://react.dev/learn/adding-interactivity'],['React – State: A Component’s Memory','https://react.dev/learn/state-a-components-memory'],['React – Queueing a Series of State Updates','https://react.dev/learn/queueing-a-series-of-state-updates']])
    ].join('')
  },
  {
    id:'forms', group:'REACT CORE', number:'07', title:'Forms & Controlled Components', short:'Input có kiểm soát, validation và submit an toàn.', category:'REACT CORE', duration:'15 phút đọc',
    intro:'Form là nơi state, event, validation và trải nghiệm người dùng gặp nhau. Hãy thiết kế form rõ ràng, dễ tiếp cận và phản hồi tốt.',
    content:()=>[
      H2('Controlled input'),
      P('Với controlled input, React state là nguồn dữ liệu chính. Giá trị input được gắn qua <code class="inline-code">value</code>, còn event <code class="inline-code">onChange</code> cập nhật state.'),
      CODE('Controlled form',`import { useState } from 'react';\n\nfunction EmailForm() {\n  const [email, setEmail] = useState('');\n  const [submitted, setSubmitted] = useState(false);\n\n  function handleSubmit(event) {\n    event.preventDefault();\n    setSubmitted(true);\n  }\n\n  return (\n    <form onSubmit={handleSubmit}>\n      <label htmlFor="email">Email</label>\n      <input\n        id="email"\n        type="email"\n        value={email}\n        onChange={(event) => setEmail(event.target.value)}\n        required\n      />\n      <button type="submit">Gửi</button>\n      {submitted && <p>Đã nhận biểu mẫu.</p>}\n    </form>\n  );\n}`),
      H2('Validation theo lớp'),
      OL(['HTML native validation: required, type=email, minLength, min, max.','Client-side validation để phản hồi nhanh và chỉ ra trường cần sửa.','Server-side validation luôn cần thiết vì client có thể bị bỏ qua hoặc giả mạo.'],'step-list'),
      H2('UX cho biểu mẫu'),
      UL(['Mỗi input có label hiển thị; placeholder không thay thế label.','Thông báo lỗi cụ thể, gắn với trường bằng aria-describedby.','Giữ nguyên dữ liệu hợp lệ khi có lỗi.','Vô hiệu hóa hoặc hiển thị trạng thái pending khi đang submit; ngăn gửi lặp.','Cho biết submit thành công và bước tiếp theo.']),
      H2('Controlled và uncontrolled'),
      COMPARE('Controlled','React state giữ giá trị hiện tại; dễ validate theo từng thay đổi và phối hợp nhiều field.','Uncontrolled','DOM giữ giá trị; đọc bằng ref hoặc FormData. Hữu ích cho một số form đơn giản hoặc tích hợp native form.'),
      CALL('Lưu ý bảo mật','Không dựa vào validation phía trình duyệt để bảo vệ dữ liệu. Luôn xác thực và phân quyền ở server; không lưu secret hoặc token nhạy cảm trong frontend.' ,'warning'),
      RES([['React – Sharing State Between Components','https://react.dev/learn/sharing-state-between-components'],['React – <input> reference','https://react.dev/reference/react-dom/components/input'],['MDN – Form validation','https://developer.mozilla.org/en-US/docs/Learn/Forms/Form_validation']])
    ].join('')
  },
  {
    id:'hooks', group:'REACT CORE', number:'08', title:'Hooks & Rules of Hooks', short:'useState, useRef, useMemo, useCallback và custom Hooks.', category:'REACT CORE', duration:'19 phút đọc',
    intro:'Hooks cho phép function component sử dụng state, context, refs và các khả năng khác của React. Nắm rõ quy tắc gọi Hooks trước khi sử dụng Hook nâng cao.',
    content:()=>[
      H2('Rules of Hooks'),
      UL(['Chỉ gọi Hook ở cấp cao nhất của function component hoặc custom Hook.','Không gọi Hook trong vòng lặp, điều kiện, hàm lồng nhau hoặc event handler.','Chỉ gọi Hook từ function component hoặc custom Hook; không gọi trong function JavaScript thông thường.']),
      CODE('Đúng: Hook ở top level',`function Profile({ userId }) {\n  const [tab, setTab] = useState('overview');\n\n  if (!userId) {\n    return <p>Chưa chọn người dùng.</p>;\n  }\n\n  return <ProfileTabs tab={tab} onChange={setTab} />;\n}`),
      H2('Các Hook thường gặp'),
      TABLE(['Hook','Dùng để','Lưu ý'],[
        ['useState','Lưu state cục bộ.','Dùng functional update khi cần.'],['useEffect','Đồng bộ với hệ thống bên ngoài.','Không dùng để tính dữ liệu có thể tính trong render.'],['useRef','Giữ giá trị mutable không kích hoạt render; truy cập DOM.','Thay đổi ref không làm UI tự cập nhật.'],['useContext','Đọc giá trị context từ provider gần nhất.','Tránh context quá lớn khiến nhiều consumer render lại.'],['useReducer','Quản lý state có nhiều nhánh transition.','Tách reducer thuần khỏi component.'],['useMemo','Cache kết quả tính toán.','Chỉ thêm khi có lý do đo được hoặc cần ổn định tham chiếu.'],['useCallback','Cache function reference.','Thường hữu ích khi phối hợp memoized child hoặc dependency.']]),
      H2('useRef không phải state'),
      CODE('Focus input',`import { useRef } from 'react';\n\nfunction SearchBox() {\n  const inputRef = useRef(null);\n\n  function focusInput() {\n    inputRef.current?.focus();\n  }\n\n  return (\n    <>\n      <input ref={inputRef} aria-label="Từ khóa" />\n      <button onClick={focusInput}>Focus</button>\n    </>\n  );\n}`),
      H2('Custom Hook'),
      P('Custom Hook đóng gói logic có state hoặc tương tác với React. Tên phải bắt đầu bằng <code class="inline-code">use</code>; Hook có thể gọi các Hook khác và được tái sử dụng ở nhiều component.'),
      CODE('useToggle.js',`import { useState } from 'react';\n\nexport function useToggle(initialValue = false) {\n  const [value, setValue] = useState(initialValue);\n  const toggle = () => setValue((current) => !current);\n\n  return [value, toggle];\n}`),
      CALL('Không tối ưu sớm','useMemo và useCallback không phải mặc định cho mọi giá trị/hàm. Hãy ưu tiên code dễ hiểu, đo hiệu năng và tối ưu khi có nguyên nhân rõ ràng.' ,'tip'),
      RES([['React – Built-in Hooks','https://react.dev/reference/react/hooks'],['Rules of React','https://react.dev/reference/rules'],['React – Reusing Logic with Custom Hooks','https://react.dev/learn/reusing-logic-with-custom-hooks']])
    ].join('')
  },
  {
    id:'effect', group:'REACT CORE', number:'09', title:'useEffect & đồng bộ hệ thống bên ngoài', short:'Effect lifecycle, dependency, cleanup và lỗi thường gặp.', category:'REACT CORE', duration:'17 phút đọc',
    intro:'useEffect dùng để đồng bộ component với hệ thống bên ngoài React như subscription, browser API hoặc kết nối. Không phải công cụ mặc định để xử lý mọi logic sau render.',
    content:()=>[
      H2('Khi nào cần useEffect?'),
      P('Hãy tự hỏi: logic này có cần đồng bộ với thứ nằm ngoài React không? Nếu chỉ tính một giá trị từ props/state, tính trực tiếp trong render. Nếu xử lý một tương tác, thường đặt logic trong event handler.'),
      CODE('Effect với cleanup',`import { useEffect, useState } from 'react';\n\nfunction WindowWidth() {\n  const [width, setWidth] = useState(window.innerWidth);\n\n  useEffect(() => {\n    function handleResize() {\n      setWidth(window.innerWidth);\n    }\n\n    window.addEventListener('resize', handleResize);\n    return () => {\n      window.removeEventListener('resize', handleResize);\n    };\n  }, []);\n\n  return <p>Chiều rộng: {width}px</p>;\n}`),
      H2('Dependency array'),
      TABLE(['Cách viết','Ý nghĩa tổng quát'],[
        ['useEffect(fn)','Effect sau mỗi lần commit render.'],['useEffect(fn, [])','Effect không phụ thuộc reactive value; chạy khi mount và cleanup khi unmount (kèm chu kỳ kiểm tra của Strict Mode trong dev).'],['useEffect(fn, [a, b])','Effect chạy lại khi a hoặc b thay đổi theo so sánh Object.is.']]),
      H2('Cleanup'),
      P('Cleanup xử lý công việc cần kết thúc trước khi Effect chạy lại và khi component rời khỏi cây: hủy timer, gỡ event listener, đóng subscription hoặc abort request. Cleanup cần đối xứng với setup.'),
      H2('Data fetching và race condition'),
      P('Khi fetch dữ liệu thủ công trong Effect, cần thể hiện loading/error và tránh kết quả request cũ ghi đè kết quả mới. Có thể dùng AbortController hoặc ignore flag. Với ứng dụng lớn, cân nhắc framework hoặc thư viện quản lý server state.'),
      CODE('AbortController pattern',`useEffect(() => {\n  const controller = new AbortController();\n\n  async function loadUser() {\n    try {\n      const response = await fetch('/api/user', {\n        signal: controller.signal,\n      });\n      if (!response.ok) throw new Error('Request failed');\n      const data = await response.json();\n      setUser(data);\n    } catch (error) {\n      if (error.name !== 'AbortError') setError(error);\n    }\n  }\n\n  loadUser();\n  return () => controller.abort();\n}, [userId]);`),
      CALL('Strict Mode','Trong môi trường phát triển, Strict Mode có thể chạy thêm một chu kỳ setup/cleanup để giúp phát hiện Effect không an toàn. Hãy viết Effect có cleanup đúng thay vì cố né hành vi kiểm tra.' ,'warning'),
      RES([['React – Synchronizing with Effects','https://react.dev/learn/synchronizing-with-effects'],['React – You Might Not Need an Effect','https://react.dev/learn/you-might-not-need-an-effect'],['React – useEffect reference','https://react.dev/reference/react/useEffect']])
    ].join('')
  },
  {
    id:'context', group:'REACT CORE', number:'10', title:'Context, useReducer & State Management', short:'Chia sẻ state, reducer và chọn công cụ quản lý trạng thái.', category:'REACT CORE', duration:'16 phút đọc',
    intro:'Khi nhiều component cần cùng dữ liệu, hãy xác định nơi sở hữu state trước. Context và reducer giải quyết các vấn đề khác nhau, không phải giải pháp thay thế mọi loại state.',
    content:()=>[
      H2('Lifting state up'),
      P('Khi hai component cần chia sẻ state, đưa state lên component cha gần nhất có thể quản lý cả hai. Cha truyền dữ liệu xuống qua props và truyền callback để con yêu cầu cập nhật.'),
      H2('Context'),
      P('Context giúp truyền dữ liệu qua cây component mà không phải chuyền props qua từng tầng. Những giá trị thường phù hợp: theme, locale hoặc thông tin phiên đăng nhập ở mức phù hợp.'),
      CODE('ThemeContext.jsx',`import { createContext, useContext, useState } from 'react';\n\nconst ThemeContext = createContext(null);\n\nexport function ThemeProvider({ children }) {\n  const [mode, setMode] = useState('light');\n  const value = { mode, setMode };\n\n  return (\n    <ThemeContext.Provider value={value}>\n      {children}\n    </ThemeContext.Provider>\n  );\n}\n\nexport function useThemeMode() {\n  const context = useContext(ThemeContext);\n  if (!context) throw new Error('Missing ThemeProvider');\n  return context;\n}`),
      H2('useReducer'),
      P('useReducer phù hợp khi state có nhiều hành động hoặc transition liên quan. Reducer là hàm thuần nhận state hiện tại và action rồi trả về state mới.'),
      CODE('Reducer',`function cartReducer(state, action) {\n  switch (action.type) {\n    case 'itemAdded':\n      return [...state, action.item];\n    case 'itemRemoved':\n      return state.filter((item) => item.id !== action.id);\n    case 'cartCleared':\n      return [];\n    default:\n      throw new Error('Unknown action');\n  }\n}`),
      H2('Phân loại state để chọn đúng công cụ'),
      TABLE(['Loại state','Ví dụ','Nơi quản lý thường gặp'],[
        ['Local UI state','Modal mở, tab đang chọn','useState trong component'],['Complex local state','Form nhiều bước, giỏ hàng nhỏ','useReducer'],['Shared UI state','Theme, locale','Context + state/reducer'],['Server state','Dữ liệu API, cache, retry','Framework loader hoặc thư viện query'],['URL state','Trang hiện tại, filter chia sẻ link','Router / query params']]),
      CALL('Đừng đưa mọi thứ vào global store','State càng gần nơi sử dụng càng dễ hiểu. Global state chỉ nên chứa dữ liệu thật sự được chia sẻ rộng và có vòng đời phù hợp.' ,'tip'),
      RES([['React – Managing State','https://react.dev/learn/managing-state'],['React – Scaling Up with Reducer and Context','https://react.dev/learn/scaling-up-with-reducer-and-context'],['React – useContext','https://react.dev/reference/react/useContext']])
    ].join('')
  },
  {
    id:'data', group:'REACT CORE', number:'11', title:'Làm việc với API & dữ liệu bất đồng bộ', short:'HTTP, loading/error, cache, retry và server state.', category:'REACT CORE', duration:'16 phút đọc',
    intro:'Ứng dụng thường lấy dữ liệu từ API. Cần xử lý vòng đời request, trạng thái giao diện, tính nhất quán và lỗi mạng một cách có chủ đích.',
    content:()=>[
      H2('Quy trình request cơ bản'),
      OL(['Xác định endpoint, method, query parameters và payload.','Gửi request; kiểm tra status code và kiểu response.','Parse response; validate dữ liệu ở ranh giới phù hợp.','Cập nhật trạng thái success hoặc error.','Xử lý loading, retry, hủy request và stale data khi cần.'],'step-list'),
      CODE('Fetch cơ bản',`async function getProducts() {\n  const response = await fetch('/api/products');\n\n  if (!response.ok) {\n    throw new Error(\`HTTP error: \${response.status}\`);\n  }\n\n  return response.json();\n}`),
      H2('Mô hình trạng thái rõ ràng'),
      CODE('useState cho request',`const [status, setStatus] = useState('idle');\nconst [data, setData] = useState([]);\nconst [error, setError] = useState(null);\n\nasync function load() {\n  setStatus('loading');\n  setError(null);\n  try {\n    const result = await getProducts();\n    setData(result);\n    setStatus('success');\n  } catch (err) {\n    setError(err);\n    setStatus('error');\n  }\n}`),
      H2('Server state khác UI state'),
      P('Server state có nguồn dữ liệu nằm ngoài client, có thể stale, cần cache, đồng bộ, retry và invalidation. UI state thường là trạng thái tạm thời do tương tác. Phân biệt hai nhóm giúp kiến trúc rõ ràng.'),
      H2('Các nguyên tắc thực hành'),
      UL(['Không giả định request luôn thành công hoặc luôn nhanh.','Đặt timeout/cancel phù hợp; tránh cập nhật UI từ request đã lỗi thời.','Định nghĩa cache policy và cách refresh dữ liệu.','Không log token, mật khẩu hoặc dữ liệu cá nhân không cần thiết.','Xử lý phân trang, lọc và sắp xếp nhất quán giữa URL và API.','Phân biệt lỗi mạng, lỗi xác thực, lỗi quyền và lỗi dữ liệu.']),
      CALL('Lưu ý','Đừng tự xây cache phức tạp nếu dự án đã có framework hoặc thư viện server-state. Dùng đúng abstraction giúp tránh lặp lại retry, deduplication và invalidation.'),
      RES([['MDN – Fetch API','https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API'],['React – Synchronizing with Effects','https://react.dev/learn/synchronizing-with-effects'],['TanStack Query','https://tanstack.com/query/latest/docs/framework/react/overview']])
    ].join('')
  },
  {
    id:'routing', group:'REACT CORE', number:'12', title:'Routing & điều hướng ứng dụng', short:'SPA, nested routes, params, query string và protected routes.', category:'REACT CORE', duration:'14 phút đọc',
    intro:'Routing ánh xạ URL tới màn hình. Một hệ thống route tốt hỗ trợ deep link, nút back/forward, nested layout và trạng thái trang có thể chia sẻ.',
    content:()=>[
      H2('Vì sao cần router?'),
      P('Một SPA có nhiều màn hình logic dù không tải lại toàn bộ document. Router quản lý URL, lịch sử trình duyệt, route matching và điều hướng.'),
      H2('Ví dụ với React Router'),
      P('Cài theo hướng dẫn phiên bản React Router bạn chọn. Ví dụ dưới đây minh họa route declarative cơ bản; API có thể thay đổi theo major version.'),
      CODE('Routes.jsx',`import { BrowserRouter, Routes, Route } from 'react-router';\n\nfunction App() {\n  return (\n    <BrowserRouter>\n      <Routes>\n        <Route path="/" element={<HomePage />} />\n        <Route path="/products" element={<ProductList />} />\n        <Route path="/products/:productId" element={<ProductDetail />} />\n        <Route path="*" element={<NotFound />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}`),
      H2('Các khái niệm nên nắm'),
      TABLE(['Khái niệm','Mục đích'],[
        ['Route params','Định danh tài nguyên trong URL, ví dụ /products/42.'],['Query string','Lưu filter/sort/page, ví dụ ?sort=price&page=2.'],['Nested routes','Dùng layout cha và vùng render route con.'],['Link / NavLink','Điều hướng client-side và thể hiện route hiện tại.'],['Not found route','Màn hình 404 khi URL không khớp.'],['Guard / authorization','Kiểm tra quyền ở UI, nhưng server vẫn phải xác thực quyền thực sự.']]),
      H2('Quy tắc URL tốt'),
      UL(['Dùng URL có ý nghĩa, nhất quán và dễ chia sẻ.','Filter quan trọng nên đồng bộ query string nếu cần bookmark.','Không nhét dữ liệu nhạy cảm vào URL.','Đảm bảo tải trực tiếp một route con không trả về 404 ở tầng hosting.']),
      CALL('Điểm cần phân biệt','Ẩn route hoặc nút ở frontend không phải là cơ chế bảo mật. Backend/API phải kiểm tra xác thực và quyền truy cập.' ,'warning'),
      RES([['React Router – Documentation','https://reactrouter.com/start/library/installation'],['React – Creating a React App','https://react.dev/learn/creating-a-react-app']])
    ].join('')
  },
  {
    id:'types-testing', group:'QUALITY & DESIGN', number:'13', title:'TypeScript, Testing & Debugging', short:'Type an toàn, kiểm thử component và quy trình tìm lỗi.', category:'CHẤT LƯỢNG', duration:'16 phút đọc',
    intro:'TypeScript giúp mô hình hóa dữ liệu và hợp đồng component. Testing giúp bảo vệ hành vi quan trọng khi code được refactor.',
    content:()=>[
      H2('TypeScript trong React'),
      P('TypeScript kiểm tra kiểu ở thời điểm phát triển. Hãy định nghĩa kiểu cho props, dữ liệu API và các trạng thái quan trọng thay vì dùng any để bỏ qua lỗi.'),
      CODE('Component.tsx',`type UserCardProps = {\n  name: string;\n  role?: 'admin' | 'member';\n  onSelect: (name: string) => void;\n};\n\nfunction UserCard({ name, role = 'member', onSelect }: UserCardProps) {\n  return (\n    <button onClick={() => onSelect(name)}>\n      {name} · {role}\n    </button>\n  );\n}`),
      H2('Testing theo hành vi người dùng'),
      P('Ưu tiên kiểm tra hành vi quan sát được thay vì chi tiết triển khai nội bộ. Test nên phản ánh cách người dùng tìm element, nhập dữ liệu, nhấn nút và nhìn thấy kết quả.'),
      TABLE(['Tầng test','Phạm vi','Công cụ thường gặp'],[
        ['Unit','Hàm thuần, reducer, utility','Vitest / Jest'],['Component / Integration','Component tương tác với DOM và dependency','React Testing Library'],['End-to-end','Luồng người dùng qua nhiều trang','Playwright / Cypress']]),
      CODE('Component test minh họa',`import { render, screen } from '@testing-library/react';\nimport userEvent from '@testing-library/user-event';\nimport { test, expect } from 'vitest';\n\ntest('tăng số đếm khi nhấn nút', async () => {\n  const user = userEvent.setup();\n  render(<Counter />);\n\n  await user.click(screen.getByRole('button', { name: /tăng/i }));\n  expect(screen.getByText('1')).toBeInTheDocument();\n});`),
      H2('Debugging có phương pháp'),
      OL(['Tái hiện lỗi và ghi lại điều kiện xảy ra.','Đọc message và stack trace; xác định component/hàm đầu tiên liên quan.','Kiểm tra props, state, network request và console warning.','Tạo ví dụ tối giản hoặc test tái hiện lỗi.','Sửa nguyên nhân gốc và chạy lại test liên quan.'],'step-list'),
      H2('Chất lượng code'),
      checklist(['Bật TypeScript strict mode phù hợp dự án.','Dùng ESLint và plugin React Hooks để phát hiện lỗi phổ biến.','Format code tự động và thống nhất naming.','Viết test cho logic nghiệp vụ và luồng có rủi ro cao.','Không bỏ qua warning về key, effect dependency hoặc accessibility.']),
      RES([['TypeScript – React guide','https://www.typescriptlang.org/docs/handbook/react.html'],['React Testing Library','https://testing-library.com/docs/react-testing-library/intro/'],['Vitest','https://vitest.dev/guide/']])
    ].join('')
  },
  {
    id:'architecture', group:'QUALITY & DESIGN', number:'14', title:'Kiến trúc, tổ chức thư mục & quy ước code', short:'Feature-based structure, separation of concerns và naming.', category:'KIẾN TRÚC', duration:'17 phút đọc',
    intro:'Kiến trúc tốt giúp một nhóm phát triển thay đổi tính năng mà không làm toàn bộ ứng dụng trở nên khó hiểu. Không có cấu trúc thư mục duy nhất phù hợp với mọi dự án.',
    content:()=>[
      H2('Nguyên tắc tổ chức'),
      UL(['Gom code theo feature hoặc domain khi dự án lớn dần.','Tách UI, business logic, data access và routing theo ranh giới dễ hiểu.','Giữ component dùng riêng gần feature; đưa thành shared khi có nhiều nơi sử dụng.','Tránh thư mục utils/hooks/components trở thành nơi chứa mọi thứ không biết đặt đâu.']),
      CODE('Cấu trúc tham khảo',`src/\n  app/\n    providers/\n    router/\n    App.tsx\n  features/\n    products/\n      components/\n      hooks/\n      api/\n      types.ts\n      pages/\n    account/\n      components/\n      api/\n      pages/\n  shared/\n    components/\n    hooks/\n    lib/\n    styles/\n  assets/\n  main.tsx`),
      H2('Quy tắc naming'),
      TABLE(['Thành phần','Quy ước thường dùng','Ví dụ'],[
        ['Component','PascalCase','ProductCard.tsx'],['Custom Hook','camelCase, bắt đầu use','useProduct.ts'],['Function / variable','camelCase','formatCurrency'],['Constant','UPPER_SNAKE_CASE khi là hằng số module','DEFAULT_PAGE_SIZE'],['Type / interface','PascalCase','ProductSummary'],['CSS class','kebab-case hoặc quy ước module','product-card']]),
      H2('Tách lớp trách nhiệm'),
      COMPARE('Presentation','Nhận props, render UI, phát callback. Giữ logic hiển thị đơn giản.','Domain / Data','Chứa quy tắc nghiệp vụ, gọi API, chuyển đổi dữ liệu và xử lý lỗi.'),
      H2('Hiệu năng, code splitting & React Compiler'),
      P('Bắt đầu bằng cách đo lường với React Developer Tools Profiler. Xác định component nào render thường xuyên, vì sao render và phần nào thực sự gây chậm. Đừng mặc định mọi lần render đều là vấn đề.'),
      UL(['Giữ state gần nơi sử dụng; tránh state toàn cục không cần thiết.','Tối ưu danh sách dài bằng pagination hoặc virtualization khi có bằng chứng cần thiết.','Tách bundle theo route hoặc tính năng để tải code khi cần.','Tối ưu ảnh, font, kích thước dependency và thời điểm tải tài nguyên.','Dùng memoization có mục đích; không bọc mọi component bằng memo một cách máy móc.']),
      CODE('Lazy loading một màn hình',`import { lazy, Suspense } from 'react';

const ReportsPage = lazy(() => import('./ReportsPage.jsx'));

function ReportsRoute() {
  return (
    <Suspense fallback={<p>Đang tải báo cáo...</p>}>
      <ReportsPage />
    </Suspense>
  );
}`),
      P('React Compiler là công cụ build-time có thể tự động memoize component và giá trị trong những dự án được cấu hình hỗ trợ. Không giả định dự án đã bật Compiler; kiểm tra cấu hình, phiên bản và lint rule trước khi dựa vào hành vi này.'),
      H2('Error Boundary & lỗi render'),
      P('Error Boundary cung cấp vùng dự phòng khi component con gặp lỗi trong quá trình render. Nó giúp cô lập lỗi ở một khu vực thay vì làm hỏng toàn bộ màn hình. Error Boundary truyền thống thường được triển khai bằng class component hoặc thư viện phù hợp.'),
      CODE('Error Boundary cơ bản',`import { Component } from 'react';

class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <p role="alert">Không thể hiển thị khu vực này.</p>;
    }
    return this.props.children;
  }
}`),
      CALL('Giới hạn của Error Boundary','Error Boundary không thay thế try/catch cho event handler, promise hoặc lỗi bất đồng bộ bên ngoài render. Hãy xử lý các trường hợp đó tại nơi thực thi và hiển thị trạng thái lỗi rõ ràng.' ,'warning'),
      H2('Quy ước code review'),
      checklist(['Tên component/hàm thể hiện ý nghĩa, tránh viết tắt khó hiểu.','Không mutate props/state; tránh side effect trong render.','Định nghĩa empty/loading/error states đầy đủ.','Không hard-code màu sắc, spacing và font lặp lại; dùng design tokens.','Không commit file build, secret hoặc dependency folder.','PR nhỏ, mô tả mục tiêu, cách test và ảnh UI khi phù hợp.']),
      CALL('Tránh over-engineering','Đừng tạo abstraction quá sớm. Bắt đầu với cấu trúc đơn giản; refactor khi có nhiều ví dụ lặp lại hoặc một ranh giới trách nhiệm đã rõ.' ,'tip'),
      RES([['React – Thinking in React','https://react.dev/learn/thinking-in-react'],['React – Rules of React','https://react.dev/reference/rules'],['React – lazy','https://react.dev/reference/react/lazy'],['React – Suspense','https://react.dev/reference/react/Suspense'],['React Compiler','https://react.dev/learn/react-compiler'],['Google TypeScript Style Guide','https://google.github.io/styleguide/tsguide.html']])
    ].join('')
  },
  {
    id:'design', group:'QUALITY & DESIGN', number:'15', title:'Quy tắc thiết kế UI/UX & Design System', short:'Visual hierarchy, spacing, màu sắc, responsive, accessibility và trạng thái UI.', category:'THIẾT KẾ GIAO DIỆN', duration:'20 phút đọc',
    intro:'Giao diện tốt không chỉ đẹp. Nó cần dễ hiểu, nhất quán, sử dụng được trên nhiều thiết bị và hỗ trợ nhiều cách tương tác.',
    content:()=>[
      H2('1. Visual hierarchy — phân cấp thị giác'),
      P('Người dùng cần nhận ra nhanh đâu là tiêu đề, nội dung chính và hành động quan trọng. Phân cấp bằng kích thước chữ, độ đậm, màu, khoảng trắng và vị trí. Mỗi màn hình nên có một mục tiêu chính dễ nhận biết.'),
      H2('2. Grid, alignment và spacing'),
      UL(['Dùng hệ spacing có nhịp, ví dụ bội số 4 hoặc 8px; không đặt margin tùy hứng.','Căn thẳng hàng theo container/grid; tránh các cạnh lệch không có chủ ý.','Giới hạn chiều rộng dòng văn bản dài để tăng khả năng đọc.','Dùng khoảng trắng để nhóm các phần liên quan và tách nhóm không liên quan.']),
      H2('3. Typography'),
      UL(['Chọn ít họ font và số lượng weight vừa đủ.','Phân cấp rõ ràng giữa display, heading, body, caption và label.','Line-height đủ thoáng; tránh đoạn văn quá dài không có heading.','Không truyền đạt ý nghĩa chỉ bằng màu hoặc kiểu chữ.']),
      H2('4. Color & design tokens'),
      P('Định nghĩa token có ý nghĩa thay vì rải mã màu trong từng component. Tách semantic role như primary, success, warning, danger, surface, text và border. Kiểm tra contrast giữa chữ và nền.'),
      CODE('Design tokens · CSS',`:root {\n  --color-primary: #6558d3;\n  --color-text: #1d2635;\n  --color-muted: #6d7889;\n  --color-surface: #ffffff;\n  --color-border: #e5e8ef;\n  --space-1: 4px;\n  --space-2: 8px;\n  --space-3: 12px;\n  --space-4: 16px;\n  --radius-card: 12px;\n}`),
      H2('5. Responsive & mobile-first'),
      UL(['Thiết kế nội dung và hành động cốt lõi cho màn hình nhỏ trước.','Dùng layout fluid với Grid/Flexbox và breakpoint theo lúc nội dung cần đổi bố cục.','Không cố định width khiến tràn ngang; kiểm thử ở nhiều chiều rộng.','Đảm bảo vùng bấm đủ rộng, có khoảng cách và dễ thao tác bằng cảm ứng.']),
      H2('6. Accessibility — khả năng tiếp cận'),
      checklist(['Dùng semantic HTML và thứ tự heading hợp lý.','Mọi input có label; icon button có accessible name.','Điều hướng được bằng bàn phím; focus state nhìn thấy rõ.','Dùng alt text phù hợp cho ảnh có ý nghĩa; ảnh trang trí có alt rỗng.','Đảm bảo contrast, không dùng màu làm tín hiệu duy nhất.','Dialog quản lý focus hợp lý; thông báo quan trọng được công bố cho assistive technology.']),
      H2('7. Đủ trạng thái cho mọi thành phần'),
      TABLE(['State','Thiết kế cần có'],[
        ['Default','Cách dùng bình thường và nội dung rõ.'],['Hover / Focus','Phản hồi tương tác; focus rõ cho bàn phím.'],['Active / Selected','Phân biệt lựa chọn hiện tại.'],['Disabled','Cho biết điều khiển không khả dụng; không chỉ giảm opacity nếu mất tương phản.'],['Loading','Cho biết đang xử lý; hạn chế gửi lặp.'],['Empty','Giải thích vì sao chưa có dữ liệu và bước tiếp theo.'],['Error','Nêu vấn đề và hành động khắc phục.'],['Success','Xác nhận kết quả và trạng thái mới.']]),
      H2('8. Form và microcopy'),
      UL(['Label mô tả rõ dữ liệu cần nhập.','Lỗi đặt gần trường liên quan, viết theo hướng hành động.','Nút dùng động từ cụ thể: “Lưu thay đổi”, “Tạo dự án”.','Xác nhận hành động quan trọng; tránh thông báo mơ hồ như “Có lỗi”.']),
      H2('9. Design system và component library'),
      P('Design system gồm nguyên tắc, token, component, pattern và tài liệu sử dụng. Component library như MUI cung cấp building blocks, nhưng đội ngũ vẫn phải định nghĩa cách dùng thống nhất, variant được phép và trải nghiệm riêng của sản phẩm.'),
      CALL('Checklist trước khi bàn giao UI','UI có phân cấp rõ? Có nhất quán spacing/font/màu? Responsive? Bàn phím dùng được? Có empty/loading/error/success? Nội dung dễ hiểu? Hình thức phản hồi có nhất quán?','tip'),
      RES([['WCAG 2.2 – W3C','https://www.w3.org/TR/WCAG22/'],['MDN – Responsive Design','https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design'],['Material Design 3','https://m3.material.io/']])
    ].join('')
  },
  {
    id:'mui-start', group:'MATERIAL UI', number:'16', title:'MUI — Tổng quan & cài đặt Material UI', short:'MUI là gì, cài package, sử dụng component và CssBaseline.', category:'MATERIAL UI', duration:'14 phút đọc',
    intro:'Material UI (MUI) là thư viện component React triển khai ngôn ngữ thiết kế Material Design. MUI giúp tăng tốc xây dựng giao diện nhưng vẫn cần quy tắc thiết kế nhất quán của sản phẩm.',
    content:()=>[
      H2('MUI gồm những gì?'),
      P('MUI Core / Material UI cung cấp các component như Button, TextField, Select, Dialog, Alert, Tabs, Card và nhiều thành phần khác. MUI System cung cấp cách viết style dựa trên theme. MUI X là nhóm component nâng cao như Data Grid và Date/Time Pickers với phạm vi package/licensing riêng.'),
      H2('Cài đặt Material UI'),
      CODE('Terminal',`npm install @mui/material @emotion/react @emotion/styled\n\n# Tuỳ chọn: bộ icon chính thức\nnpm install @mui/icons-material`),
      P('React và React DOM là peer dependencies, nên cần có trong dự án. MUI dùng Emotion làm styling engine mặc định. Nếu dùng icon package, import icon riêng theo nhu cầu để kiểm soát bundle.'),
      H2('Component đầu tiên'),
      CODE('ButtonUsage.jsx',`import Button from '@mui/material/Button';\n\nexport default function ButtonUsage() {\n  return (\n    <Button variant="contained" color="primary">\n      Bắt đầu\n    </Button>\n  );\n}`),
      H2('Variant và props thường gặp'),
      TABLE(['Prop','Ví dụ','Ý nghĩa'],[
        ['variant','text / outlined / contained','Mức nhấn thị giác của component.'],['color','primary / secondary / success / error','Vai trò màu theo theme.'],['size','small / medium / large','Kích thước component.'],['disabled','disabled','Trạng thái không tương tác.'],['fullWidth','fullWidth','Chiếm toàn bộ bề ngang container khi component hỗ trợ.']]),
      H2('CssBaseline và viewport'),
      CODE('main.jsx',`import CssBaseline from '@mui/material/CssBaseline';\nimport { ThemeProvider, createTheme } from '@mui/material/styles';\n\nconst theme = createTheme();\n\nfunction Root() {\n  return (\n    <ThemeProvider theme={theme}>\n      <CssBaseline />\n      <App />\n    </ThemeProvider>\n  );\n}`),
      P('Đảm bảo trang có thẻ viewport responsive trong document head. CssBaseline cung cấp reset CSS phù hợp với MUI; không bắt buộc nhưng thường hữu ích.'),
      H2('Ví dụ ghép các component'),
      CODE('ProductForm.jsx',`import Stack from '@mui/material/Stack';\nimport TextField from '@mui/material/TextField';\nimport Button from '@mui/material/Button';\n\nfunction ProductForm() {\n  return (\n    <Stack spacing={2} maxWidth={420}>\n      <TextField label="Tên sản phẩm" required />\n      <TextField label="Giá bán" type="number" />\n      <Button variant="contained">Lưu sản phẩm</Button>\n    </Stack>\n  );\n}`),
      CALL('MUI không thay thế thiết kế','Chọn component theo mục tiêu, giới hạn số variant, định nghĩa theme chung và kiểm tra accessibility. Không nên ghép component tùy ý mà thiếu quy tắc sử dụng.'),
      RES([['MUI – Installation','https://mui.com/material-ui/getting-started/installation/'],['MUI – Usage','https://mui.com/material-ui/getting-started/usage/'],['MUI – Component demos','https://mui.com/material-ui/react-button/']])
    ].join('')
  },
  {
    id:'mui-theme', group:'MATERIAL UI', number:'17', title:'MUI Theme, sx, styled & Responsive', short:'createTheme, ThemeProvider, palette, typography, spacing và breakpoint.', category:'MATERIAL UI', duration:'18 phút đọc',
    intro:'Theme là trung tâm của tính nhất quán trong MUI. Thay vì style rời rạc từng component, hãy định nghĩa ngôn ngữ giao diện tại một nơi.',
    content:()=>[
      H2('createTheme và ThemeProvider'),
      P('createTheme tạo theme object. ThemeProvider cung cấp theme cho các component phía dưới trong React tree thông qua Context.'),
      CODE('theme.js',`import { createTheme } from '@mui/material/styles';\n\nexport const theme = createTheme({\n  palette: {\n    mode: 'light',\n    primary: { main: '#6558D3' },\n    secondary: { main: '#E98A55' },\n    success: { main: '#279A73' },\n  },\n  typography: {\n    fontFamily: 'Inter, Arial, sans-serif',\n    h1: { fontWeight: 800 },\n    button: { textTransform: 'none', fontWeight: 700 },\n  },\n  shape: { borderRadius: 10 },\n  spacing: 8,\n});`),
      H2('Các phần quan trọng của theme'),
      TABLE(['Phần','Vai trò'],[
        ['palette','Màu semantic: primary, secondary, error, warning, info, success, text, background.'],['typography','Font family, size, weight, line-height và variants.'],['spacing','Thang khoảng cách dùng trong sx và component.'],['breakpoints','Ngưỡng responsive cho layout.'],['shape','Một số thuộc tính hình dạng như border radius.'],['components','defaultProps, styleOverrides và variants ở cấp component.']]),
      H2('sx prop'),
      P('sx là cách viết style ngắn gọn có hiểu biết về theme. Giá trị có thể tham chiếu palette, spacing và breakpoint.'),
      CODE('sx prop',`import Box from '@mui/material/Box';\n\nfunction SummaryPanel() {\n  return (\n    <Box\n      sx={{\n        p: 3,\n        borderRadius: 2,\n        bgcolor: 'background.paper',\n        color: 'text.primary',\n        boxShadow: 1,\n        width: { xs: '100%', md: 420 },\n      }}\n    >\n      Nội dung dashboard\n    </Box>\n  );\n}`),
      H2('styled API'),
      P('styled phù hợp khi muốn tạo component được style ổn định, tái sử dụng và có logic dựa trên props/theme. Dùng sx cho style cục bộ; styled cho abstraction có tên và được dùng lại.'),
      CODE('styled component',`import { styled } from '@mui/material/styles';\nimport Button from '@mui/material/Button';\n\nconst PrimaryAction = styled(Button)(({ theme }) => ({\n  borderRadius: theme.shape.borderRadius * 2,\n  paddingInline: theme.spacing(3),\n  boxShadow: 'none',\n}));`),
      H2('Responsive breakpoints'),
      P('MUI mặc định có các breakpoint xs, sm, md, lg, xl. Dùng object syntax trong sx khi một thuộc tính thay đổi theo viewport; dùng Grid/Stack để tổ chức layout theo cấu trúc.'),
      CODE('Responsive layout',`<Box\n  sx={{\n    display: 'grid',\n    gridTemplateColumns: {\n      xs: '1fr',\n      md: 'repeat(2, minmax(0, 1fr))',\n      lg: 'repeat(3, minmax(0, 1fr))',\n    },\n    gap: 2,\n  }}\n>\n  {items.map((item) => (\n    <ProductCard key={item.id} product={item} />\n  ))}\n</Box>`),
      CALL('Quy tắc theme','Định nghĩa palette, typography và spacing ở theme; tránh dùng màu hex, pixel và override rải rác khi đã có token phù hợp. Giới hạn việc ghi đè sâu vào CSS nội bộ của MUI.' ,'tip'),
      RES([['MUI – Theming','https://mui.com/material-ui/customization/theming/'],['MUI – The sx prop','https://mui.com/system/getting-started/the-sx-prop/'],['MUI – Breakpoints','https://mui.com/material-ui/customization/breakpoints/'],['MUI – Styled components','https://mui.com/system/styled/']])
    ].join('')
  },
  {
    id:'mui-patterns', group:'MATERIAL UI', number:'18', title:'MUI Component Patterns & Accessibility', short:'Form, Dialog, Snackbar, Table, Grid/Stack, icon và quy tắc override.', category:'MATERIAL UI', duration:'18 phút đọc',
    intro:'Sử dụng MUI hiệu quả là chọn đúng component, ghép theo pattern rõ ràng và cấu hình hành vi/accessibility phù hợp.',
    content:()=>[
      H2('Các nhóm component thường dùng'),
      TABLE(['Nhóm','Component gợi ý','Tình huống'],[
        ['Layout','Box, Stack, Grid, Container','Bố trí khoảng cách, lưới và giới hạn chiều rộng.'],['Inputs','TextField, Select, Checkbox, Radio, Switch','Nhập liệu và lựa chọn.'],['Feedback','Alert, Snackbar, CircularProgress, Skeleton','Thông báo, tải dữ liệu.'],['Navigation','Tabs, Breadcrumbs, Drawer, Menu','Điều hướng và phân cấp.'],['Overlay','Dialog, Popover, Tooltip','Hành động phụ, chi tiết hoặc trợ giúp.'],['Data display','Table, Card, List, Chip','Hiển thị và phân loại dữ liệu.']]),
      H2('Form có label và validation'),
      CODE('TextField pattern',`<TextField\n  label="Địa chỉ email"\n  type="email"\n  value={email}\n  onChange={(event) => setEmail(event.target.value)}\n  error={Boolean(emailError)}\n  helperText={emailError || ' '}\n  fullWidth\n  required\n/>`),
      H2('Dialog và xác nhận hành động'),
      P('Dialog phù hợp cho nội dung cần tập trung hoặc xác nhận. Dùng tiêu đề rõ, mô tả hệ quả, nút hủy và nút xác nhận có nhãn cụ thể. Với hành động phá hủy dữ liệu, làm rõ đây là hành động khó đảo ngược.'),
      CODE('Dialog pattern',`<Dialog open={open} onClose={handleClose}>\n  <DialogTitle>Xóa bản ghi?</DialogTitle>\n  <DialogContent>\n    <DialogContentText>\n      Bản ghi sẽ không còn hiển thị trong danh sách.\n    </DialogContentText>\n  </DialogContent>\n  <DialogActions>\n    <Button onClick={handleClose}>Hủy</Button>\n    <Button color="error" onClick={handleDelete}>Xóa</Button>\n  </DialogActions>\n</Dialog>`),
      H2('Snackbar / Alert'),
      P('Snackbar phù hợp thông báo ngắn, không chặn luồng. Alert phù hợp khi thông tin cần ở lại trong nội dung. Không dùng snackbar làm nơi duy nhất hiển thị lỗi quan trọng mà người dùng phải xử lý.'),
      H2('Accessibility khi dùng MUI'),
      checklist(['Gán label cho TextField và tên có ý nghĩa cho icon-only button.','Đảm bảo dialog có title/description và focus được quản lý đúng.','Không bỏ focus outline nếu không thay bằng trạng thái focus rõ ràng.','Dùng color/contrast đủ tốt ở light và dark mode.','Kiểm tra bàn phím và screen reader; không giả định component library đảm bảo toàn bộ trải nghiệm.']),
      H2('Quy tắc tùy biến'),
      UL(['Ưu tiên theme components.styleOverrides hoặc variants cho quy tắc dùng chung.','Dùng sx khi style chỉ áp dụng ở một vị trí và cần gắn với theme.','Tạo wrapper component nếu dự án cần giới hạn API hoặc chuẩn hóa cấu hình.','Không ghi đè selector nội bộ mong manh nếu có API chính thức.','Kiểm tra API đúng major version; MUI X có thể có package và license khác MUI Core.']),
      CALL('Mẫu chọn component','Dùng Stack cho xếp dọc/ngang đơn giản; Grid hoặc CSS Grid cho bố cục lưới; Box cho wrapper; Container để giới hạn bề ngang; Dialog cho tác vụ cần focus.' ,'tip'),
      RES([['MUI – Accessibility','https://mui.com/material-ui/guides/accessibility/'],['MUI – Text Field','https://mui.com/material-ui/react-text-field/'],['MUI – Dialog','https://mui.com/material-ui/react-dialog/'],['MUI – Snackbar','https://mui.com/material-ui/react-snackbar/'],['MUI – Grid','https://mui.com/material-ui/react-grid/']])
    ].join('')
  },
  {
    id:'capstone', group:'DỰ ÁN TỔNG HỢP', number:'19', title:'Dự án cuối khóa & checklist đi làm', short:'Xây dashboard quản lý công việc bằng React + MUI.', category:'CAPSTONE', duration:'20 phút đọc',
    intro:'Một dự án tổng hợp giúp kết nối component, state, form, API, routing, design system, MUI và testing thành một ứng dụng có thể trình bày.',
    content:()=>[
      H2('Đề bài: Task & Project Dashboard'),
      P('Xây ứng dụng quản lý dự án nhỏ gồm dashboard, danh sách công việc, trang chi tiết, biểu mẫu tạo/cập nhật và thiết lập người dùng. Dùng React + TypeScript + MUI; chọn router và giải pháp server state theo nhu cầu.'),
      H2('Phạm vi chức năng'),
      checklist(['Dashboard: tổng số task, task theo trạng thái và hoạt động gần đây.','Task list: tìm kiếm, lọc trạng thái, sắp xếp và phân trang.','Task detail: xem nội dung, cập nhật trạng thái và assignee.','Create/Edit form: validate, loading, success và error.','Routing: dashboard, task list, task detail, settings và not-found.','Responsive: layout usable trên desktop, tablet và mobile.','Accessibility: label, keyboard navigation, focus và contrast.']),
      H2('Thiết kế kiến trúc'),
      CODE('Gợi ý cấu trúc',`src/\n  app/\n    router/\n    providers/\n  features/\n    dashboard/\n    tasks/\n      api/\n      components/\n      hooks/\n      pages/\n      types.ts\n    settings/\n  shared/\n    components/\n    theme/\n    utils/\n  main.tsx`),
      H2('Các mốc triển khai'),
      OL(['Phác thảo user flow và wireframe; xác định trạng thái từng màn hình.','Thiết lập Vite, React, TypeScript, Router và MUI ThemeProvider.','Xây layout chính: AppShell, Sidebar/Navigation, Header và content area.','Xây Task domain: types, API layer, list/detail/form.','Thêm filter, URL query state, loading/error/empty state.','Viết test cho reducer, form validation và hành vi chính.','Kiểm tra responsive, accessibility, bundle và production build.','Viết README gồm mục tiêu, tính năng, quyết định kiến trúc và hướng dẫn chạy.'],'step-list'),
      H2('Definition of Done'),
      checklist(['Không có lỗi console hoặc warning React quan trọng.','Không có key không ổn định, mutate state hoặc Effect không cần thiết.','Có đủ loading, empty, error, success cho các luồng dữ liệu.','Form có validation phía client và giả định validation server.','Các route tải trực tiếp và hoạt động với back/forward.','UI dùng theme/token thay vì style rời rạc.','Có test cho các hành vi quan trọng.','README và ảnh demo rõ ràng; không commit secret.']),
      H2('Checklist năng lực sau lộ trình'),
      TABLE(['Bạn có thể…','Đạt khi…'],[
        ['Tư duy component','Tách UI hợp lý và mô tả luồng props/state.'],['Quản lý state','Chọn đúng local/shared/server/URL state.'],['Dùng Hooks','Tuân thủ Rules of Hooks, hiểu Effect và cleanup.'],['Xử lý dữ liệu','Xử lý API, lỗi, loading, cache và race condition.'],['Thiết kế UI','Có phân cấp, responsive, accessibility và design tokens.'],['Dùng MUI','Tạo theme, chọn component, sx và pattern hợp lý.'],['Đảm bảo chất lượng','TypeScript, test, lint, debug và build.']]),
      CALL('Bước tiếp theo','Sau dự án này, hãy chọn một hướng chuyên sâu: React + framework full-stack, frontend architecture, design systems, data-heavy dashboards hoặc accessibility. Duy trì thói quen đọc changelog và tài liệu chính thức.' ,'tip'),
      RES([['React – Learn','https://react.dev/learn'],['MUI – Documentation','https://mui.com/material-ui/getting-started/'],['React Router','https://reactrouter.com/'],['TypeScript Handbook','https://www.typescriptlang.org/docs/']])
    ].join('')
  }
];
