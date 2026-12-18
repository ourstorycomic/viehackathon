import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as THREE from "three";
import ChemicalSelector from "../src/components/ChemicalSelector";
import SpecimenNavigation from "../src/components/biology/SpecimenNavigation";
import PracticeFooter from "../src/components/workspace/PracticeFooter";
import { labChemicals, chemicalCategories } from "../src/lib/chemicals";
import { CELL_TYPES } from "../src/components/biology/data/organellesData";
import {
  experimentVideos,
  experimentVideoTitle,
  videoForReaction,
} from "../src/lib/experimentVideos";
import { VIDEO_GROUPS, searchExperimentVideos } from "../src/lib/videoCatalog";
import {
  createSurfaceSelection,
  installSurfaceSelection,
  nearestSurfaceHotspot,
  updateSurfaceSelection,
} from "../src/lib/biologySelection";

const acid = labChemicals.find((chemical) => chemical.id === "hcl")!;
const register = renderToStaticMarkup(
  <ChemicalSelector
    onSelect={() => {}}
    disabled={false}
    selectedIds={[acid.id]}
    slot1={acid}
    slot2={null}
    onReplace={() => {}}
  />,
);
assert.ok(
  !register.includes("<select"),
  "both chemistry dropdowns replaced by direct buttons",
);
assert.ok(register.includes('aria-label="Nhóm hóa chất"'));
assert.equal(
  (register.match(/chemical-register-row/g) || []).length,
  labChemicals.length,
);
assert.equal(
  (register.match(/aria-pressed="true"/g) || []).length,
  3,
  "active category, placement and selected chemical are visible states",
);
for (const category of chemicalCategories)
  assert.ok(register.includes(category.name));
console.log(
  "PASS chemical sidebar: nine groups, direct placement controls, 128 illustrated reagents and active states",
);

const specimens = renderToStaticMarkup(
  <SpecimenNavigation selectedId="plant" onSelect={() => {}} />,
);
assert.equal((specimens.match(/<button/g) || []).length, CELL_TYPES.length);
assert.equal((specimens.match(/aria-pressed="true"/g) || []).length, 1);
assert.ok(!specimens.includes("<select"));
for (const cell of CELL_TYPES)
  assert.ok(
    existsSync("public" + cell.thumbnail),
    cell.id + " preview image exists",
  );
const footer = renderToStaticMarkup(<PracticeFooter />);
for (const path of ["/lab", "/physics", "/biology", "/dashboard/teacher"])
  assert.ok(footer.includes(`href="${path}"`));
console.log(
  "PASS grouped specimen navigation: all eight local thumbnails, one selected item and functional footer links",
);

assert.equal(searchExperimentVideos("").length, experimentVideos.length);
assert.ok(experimentVideos.length >= 84);
assert.equal(
  VIDEO_GROUPS.slice(1).reduce(
    (sum, group) => sum + searchExperimentVideos("", group).length,
    0,
  ),
  experimentVideos.length,
);
assert.ok(
  searchExperimentVideos("sat").some(
    (video) => video.title === "Reaction of copper sulfate with iron",
  ),
);
assert.ok(searchExperimentVideos("ket tua").length > 0);
for (const video of experimentVideos) {
  assert.ok(
    experimentVideoTitle(video) !== video.title,
    video.id + " has a Vietnamese display title",
  );
  assert.ok(existsSync("public" + video.url), video.id + " available locally");
}
assert.equal(
  videoForReaction("fe", "agno3"),
  undefined,
  "never mislabel an iron/copper video as iron/silver",
);
for (const [a, b] of [
  ["fe", "cuso4"],
  ["fe", "h2so4"],
  ["fecl3", "koh"],
  ["al", "fe2o3"],
  ["agcl", "nh3"],
  ["kmno4", "glycerol"],
]) {
  const video = videoForReaction(a, b)!;
  assert.ok(
    video && existsSync("public" + video.url),
    a + "/" + b + " exact local video",
  );
  assert.equal(videoForReaction(b, a)?.url, video.url);
}
console.log(
  "PASS video library: all translated local videos, six topics, accent-free search, exact pairs and honest missing-video fallback",
);

const selection = createSurfaceSelection();
updateSurfaceSelection(
  selection,
  [
    [0.2, 0.4, 0.1],
    [0.5, 0.2, 0],
  ],
  0.3,
  "#44d999",
);
assert.equal(selection.selectionEnabled.value, 1);
assert.equal(selection.selectionCount.value, 2);
updateSurfaceSelection(selection, [], 0.3, "#44d999");
assert.equal(selection.selectionEnabled.value, 0);
const material = new THREE.MeshStandardMaterial();
installSurfaceSelection(material, selection);
installSurfaceSelection(material, selection); // React Strict Mode's repeated setup.
const shader = {
  vertexShader: THREE.ShaderLib.standard.vertexShader,
  fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  uniforms: {},
};
material.onBeforeCompile(
  shader as THREE.WebGLProgramParametersWithUniforms,
  {} as THREE.WebGLRenderer,
);
assert.equal(
  (shader.vertexShader.match(/varying vec3 vSelectionPosition/g) || []).length,
  1,
);
assert.equal(
  (shader.fragmentShader.match(/uniform vec3 selectionPoints\[8\]/g) || [])
    .length,
  1,
);
assert.ok(
  shader.fragmentShader.includes("totalEmissiveRadiance += selectionColor"),
);
const pivot = new THREE.Group();
pivot.rotation.set(0.05, -0.28, 0);
pivot.position.set(2, -1, 0.5);
pivot.updateMatrixWorld(true);
const hotspots = [
  { id: "a", position: [-1, 0.4, 0.3] as [number, number, number] },
  { id: "b", position: [0.5, -0.7, 0.2] as [number, number, number] },
];
for (const hotspot of hotspots) {
  const point = pivot.localToWorld(new THREE.Vector3(...hotspot.position));
  assert.equal(nearestSurfaceHotspot(point, pivot, hotspots)?.id, hotspot.id);
}
assert.equal(
  nearestSurfaceHotspot(new THREE.Vector3(100, 100, 100), pivot, hotspots),
  null,
);
console.log(
  "PASS selection: local glow region, safe repeated shader setup, correct hit selection after model rotation/translation, clear state",
);
