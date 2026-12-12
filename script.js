document.documentElement.classList.add("js");
const $ = (selector) => document.querySelector(selector);
$("#theme").onclick = () => {
  const root = document.documentElement;
  const dark = root.style.colorScheme
    ? root.style.colorScheme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  root.style.colorScheme = dark ? "light" : "dark";
};
$("#ray").onclick = (e) =>
  e.currentTarget.setAttribute(
    "aria-pressed",
    document.body.classList.toggle("xray"),
  );
$("#print").onclick = () => window.print();
let screenIndex = 0;
const faces = [
  $("#face").innerHTML,
  '<path d="M157 91h22m31 0h22m-64 23q24 24 48 0" fill="none" stroke-width="7"/>',
  '<text x="192" y="102" fill="white" stroke="none" font-size="22" text-anchor="middle">127.0.0.1</text><text x="192" y="129" fill="white" stroke="none" font-size="16" text-anchor="middle">Home.</text>',
];
$("#computer").onclick = () => {
  screenIndex = (screenIndex + 1) % faces.length;
  $("#face").innerHTML = faces[screenIndex];
  $("#computer").setAttribute(
    "aria-label",
    ["Smile", "Eyes closed", "127.0.0.1, home"][screenIndex] +
      ". Change display",
  );
};
const dialog = $("dialog");
let timer;
$("#try").onclick = () => {
  const end = Date.now() + 20000;
  $("#time").textContent = "20";
  dialog.showModal();
  timer = setInterval(() => {
    const left = Math.ceil((end - Date.now()) / 1000);
    if (left <= 0) dialog.close();
    else $("#time").textContent = left;
  }, 200);
};
dialog.onclose = () => clearInterval(timer);

const svg = $("#wires");
const colors = [
  "#3159ef",
  "#ff6333",
  "#00a287",
  "#8152ee",
  "#eba217",
  "#f04d87",
  "#2885d7",
];
const links = [...document.querySelectorAll("[data-ports]")].flatMap((device) =>
  device.dataset.ports.split(" ").map((id) => ({ skill: $("#" + id), device })),
);
const buttons = [...document.querySelectorAll("#board button")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let selected, frame, drag;
function point(el) {
  const r = el.querySelector("i").getBoundingClientRect();
  const box = svg.getBoundingClientRect();
  return [r.x + r.width / 2 - box.x, r.y + r.height / 2 - box.y];
}
function draw(wave = 0) {
  svg.innerHTML = links
    .map((link, index) => {
      const { skill, device } = link;
      if (selected && selected !== skill && selected !== device) return "";
      const [x, y] = point(skill),
        [u, v] = point(device);
      const width = u - x;
      const size = width < 180 ? 5 : 9;
      const sag = Math.min(56, width * 0.22) + wave * (index % 2 ? 1 : -0.8);
      const held = drag?.index === index;
      const d = held
        ? `M${x} ${y} Q${(x + drag.x) / 2} ${drag.y} ${drag.x} ${drag.y} Q${(u + drag.x) / 2} ${drag.y} ${u} ${v}`
        : `M${x} ${y} C${x + width * 0.32} ${y + sag} ${u - width * 0.34} ${v + sag} ${u} ${v}`;
      return `<g fill="none" stroke-linecap="round">
      <path d="${d}" stroke="#172348" stroke-width="${size + 2}"/>
      <path d="${d}" stroke="${colors[index]}" stroke-width="${size}"/>
      <path d="${d}" transform="translate(0 -1)" stroke="#fff6" stroke-width="1.5"/>
      <path class="hit" data-index="${index}" d="${d}" stroke="transparent" stroke-width="18"/>
    </g>`;
    })
    .join("");
}
function settle(amplitude = 64) {
  cancelAnimationFrame(frame);
  const start = performance.now();
  function tick() {
    const t = (performance.now() - start) / 1000;
    if (reduced.matches || t > 0.85) return draw();
    draw(Math.sin(t * 17) * amplitude * Math.exp(-5 * t));
    frame = requestAnimationFrame(tick);
  }
  tick();
}
function trace(button) {
  selected = selected === button ? null : button;
  buttons.forEach((b) => b.setAttribute("aria-pressed", b === selected));
  const matches = links.filter(
    (l) => l.skill === selected || l.device === selected,
  );
  const name = (b) => b.querySelector("span")?.firstChild.data || b.textContent;
  $("#status").textContent = !selected
    ? "All connections shown. Python is unplugged."
    : name(selected) +
      " → " +
      (matches
        .map(({ skill, device }) => {
          const other = selected === skill ? device : skill;
          const note =
            device.dataset.ports === "js cs"
              ? skill.id === "cs"
                ? " (concept)"
                : " (demo)"
              : "";
          return name(other) + note;
        })
        .join(", ") || "Unplugged. No project here uses this yet.");
  settle();
}
buttons.forEach((b) => (b.onclick = () => trace(b)));
$("#reset").onclick = () => trace(null);
svg.onpointerdown = (e) => {
  if (!e.target.matches(".hit") || drag) return;
  cancelAnimationFrame(frame);
  svg.setPointerCapture(e.pointerId);
  drag = { index: Number(e.target.dataset.index), id: e.pointerId };
  svg.onpointermove(e);
};
svg.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const box = svg.getBoundingClientRect();
  drag.x = Math.max(
    point(links[drag.index].skill)[0],
    Math.min(point(links[drag.index].device)[0], e.clientX - box.x),
  );
  drag.y = Math.max(0, Math.min(box.height, e.clientY - box.y));
  draw();
};
svg.onlostpointercapture = (e) => {
  if (drag?.id !== e.pointerId) return;
  const link = links[drag.index];
  const offset = drag.y - (point(link.skill)[1] + point(link.device)[1]) / 2;
  drag = null;
  settle(Math.max(-90, Math.min(90, offset)));
};
new ResizeObserver(() => draw()).observe($("#board"));
trace(null);
