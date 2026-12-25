const image = document.querySelector("#ukraine-image");
const overlay = document.querySelector("#map-overlay");
const regions = document.querySelector("#region");
const nameLabel = document.querySelector("#region-name");
const locationLabel = document.querySelector("#region-location");
const centerLabel = document.querySelector("#region-center");
const centerTerm = document.querySelector("#center-term");
const more = document.querySelector("#region-link");

const areas = [...document.querySelectorAll("#ukraine area")].map(area => ({
  element: area,
  points: area.coords.split(",").map(Number)
}));
const units = new Map();

for (const area of areas) {
  const { region } = area.element.dataset;
  if (!units.has(region)) units.set(region, []);
  units.get(region).push(area);
}

const sortedUnits = [...units].sort(([, [a]], [, [b]]) => a.element.alt.localeCompare(b.element.alt, "uk"));
for (const [region, [area]] of sortedUnits) {
  regions.add(new Option(area.element.alt, region));
}
regions.disabled = false;

function resizeAreas() {
  const scaleX = image.clientWidth / image.naturalWidth;
  const scaleY = image.clientHeight / image.naturalHeight;
  for (const { element, points } of areas) {
    element.coords = points.map((value, index) => Math.round(value * (index % 2 ? scaleY : scaleX))).join(",");
  }
}

function selectRegion(region) {
  const unit = units.get(region);
  if (!unit) return;

  const { element } = unit[0];
  regions.value = region;
  nameLabel.textContent = element.alt;
  locationLabel.textContent = element.dataset.kind;
  centerTerm.hidden = centerLabel.hidden = !element.dataset.center;
  centerLabel.textContent = element.dataset.center ?? "";
  more.href = element.href;
  more.hidden = false;

  overlay.replaceChildren(...unit.map(({ points }) => {
    const polygon = document.createElementNS(overlay.namespaceURI, "polygon");
    polygon.setAttribute("points", points.join(","));
    polygon.setAttribute("vector-effect", "non-scaling-stroke");
    return polygon;
  }));
}

document.querySelector("#ukraine").addEventListener("click", event => {
  if (!(event.target instanceof HTMLAreaElement) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  selectRegion(event.target.dataset.region);
});

regions.addEventListener("change", () => selectRegion(regions.value));
const resizeObserver = new ResizeObserver(() => {
  if (image.naturalWidth) resizeAreas();
});
resizeObserver.observe(image);
image.addEventListener("load", resizeAreas);
