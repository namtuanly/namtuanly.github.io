// English-only map of the office (OpenStreetMap data, drawn with OpenLayers).
// Google Maps always adds Japanese labels in Japan, even with hl=en.
import Map from "ol/Map.js";
import View from "ol/View.js";
import Overlay from "ol/Overlay.js";
import LayerGroup from "ol/layer/Group.js";
import { fromLonLat } from "ol/proj.js";
import { defaults as defaultControls } from "ol/control/defaults.js";
import { defaults as defaultInteractions } from "ol/interaction/defaults.js";
import { apply } from "ol-mapbox-style";

const box = document.getElementById("contact-map");
const office = [139.382217, 35.620386];
const station = [139.38, 35.6142]; // Minami-Osawa Station
const center = [139.3812, 35.6179]; // between the two
const english = ["coalesce", ["get", "name:en"], ""];

// if the map data cannot be loaded, show Google Maps instead
const useGoogleMaps = (error) => {
  console.warn(error);
  const frame = document.createElement("iframe");
  frame.className = "contact-map";
  frame.title = "Office location on Google Maps";
  frame.src = `https://maps.google.com/maps?q=${office[1]},${office[0]}&z=16&hl=en&output=embed`;
  box.replaceWith(frame);
};

const start = async () => {
  const response = await fetch("https://tiles.openfreemap.org/styles/liberty");
  if (!response.ok) throw new Error(`map style: ${response.status}`);
  const style = await response.json();

  // keep English names only, and leave out 3D buildings
  // ("name_en" is not used: it falls back to the Japanese name)
  style.layers = style.layers.filter((layer) => layer.type !== "fill-extrusion");
  for (const layer of style.layers)
    if (layer.type === "symbol" && JSON.stringify(layer.layout?.["text-field"] ?? "").includes("name")) {
      layer.layout["text-field"] = english;
      // places without an English name: hide their icons too
      if (layer.id.startsWith("poi")) layer.filter = ["all", ["has", "name:en"], ...(layer.filter ? [layer.filter] : [])];
    }

  const tiles = new LayerGroup();
  await apply(tiles, style);

  // wheel and drag work after a click or tap on the map, so the page still scrolls
  box.tabIndex = 0;
  const pin = document.createElement("div");
  pin.className = "map-pin";
  pin.innerHTML =
    '<div class="map-pin-label"><strong>Building 9</strong><br>Tokyo Metropolitan University</div>' +
    '<svg viewBox="0 0 26 36" width="28" height="39" aria-hidden="true"><path d="M13 0a13 13 0 0 0-13 13c0 9 13 23 13 23s13-14 13-23A13 13 0 0 0 13 0z" fill="#d93025"/><circle cx="13" cy="13" r="5" fill="#fff"/></svg>';

  const stop = document.createElement("div");
  stop.className = "map-station";
  stop.textContent = "Minami-Osawa Station";

  new Map({
    target: box,
    layers: [tiles],
    controls: defaultControls({ rotate: false, attributionOptions: { collapsible: false } }),
    interactions: defaultInteractions({ onFocusOnly: true, altShiftDragRotate: false, pinchRotate: false }),
    overlays: [
      new Overlay({ element: pin, position: fromLonLat(office), positioning: "bottom-center", stopEvent: false }),
      new Overlay({ element: stop, position: fromLonLat(station), positioning: "center-center", stopEvent: false }),
    ],
    view: new View({ center: fromLonLat(center), zoom: 15.2, minZoom: 5, maxZoom: 19 }),
  });
};

start().catch(useGoogleMaps);
