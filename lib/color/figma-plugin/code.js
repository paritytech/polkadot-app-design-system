// Polkadot App colors: a Figma plugin that writes the generated palette into
// local variables. It works on every Figma plan, unlike the Variables REST API.
//
// It offers two imports:
// - Add: creates or updates a separate collection, "Theme (generated)", with
//   the same token names and modes as Theme. Nothing else in the file changes.
// - Apply: writes the generated values into the file's own Theme collection,
//   so every screen bound to it shows the generated palette. Meant for a copy
//   of the library, to review the palette on real screens. It replaces Theme's
//   aliases with plain colors and keeps its descriptions and scopes.
//
// Both update variables by name, add the ones that are missing and never
// delete anything. The build replaces the DATA placeholder with the palette.

const DATA = /* __DATA__ */ [];

async function findCollection(name) {
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  return existing.find((c) => c.name === name);
}

/** Mode ids for spec.modes, in order. Adds missing modes only when asked. */
function resolveModes(collection, spec, addMissing, log) {
  return spec.modes.map((name, i) => {
    let mode = collection.modes.find((m) => m.name === name);
    if (mode) return mode.modeId;
    if (!addMissing) {
      log.push(`No mode "${name}" in ${collection.name}: skipped`);
      return null;
    }
    if (i === 0 && collection.modes.length === 1 && !spec.modes.includes(collection.modes[0].name)) {
      collection.renameMode(collection.modes[0].modeId, name);
      return collection.modes[0].modeId;
    }
    try {
      return collection.addMode(name);
    } catch (e) {
      log.push(`${collection.name}: could not add mode "${name}" (your Figma plan may limit modes per collection)`);
      return null;
    }
  });
}

async function writeVariables(collection, spec, modeIds, keepMeta) {
  const variables = await figma.variables.getLocalVariablesAsync('COLOR');
  const byName = new Map(variables.filter((v) => v.variableCollectionId === collection.id).map((v) => [v.name, v]));
  let created = 0;
  let updated = 0;
  for (const v of spec.variables) {
    let variable = byName.get(v.name);
    if (variable) updated++;
    else {
      variable = figma.variables.createVariable(v.name, collection, 'COLOR');
      created++;
    }
    if (!keepMeta || !byName.has(v.name)) {
      variable.scopes = v.scopes;
      variable.description = v.description;
    }
    v.values.forEach(([r, g, b, a], i) => {
      if (modeIds[i]) variable.setValueForMode(modeIds[i], { r, g, b, a });
    });
  }
  return { created, updated };
}

async function add(spec) {
  const log = [];
  let collection = await findCollection(spec.name);
  if (!collection) {
    collection = figma.variables.createVariableCollection(spec.name);
    log.push(`Created the collection ${spec.name}`);
  }
  const modeIds = resolveModes(collection, spec, true, log);
  const { created, updated } = await writeVariables(collection, spec, modeIds, false);
  log.push(`${spec.name}: ${created} variables added, ${updated} updated, in ${modeIds.filter(Boolean).length} modes`);
  return log;
}

async function apply(spec) {
  const log = [];
  const collection = await findCollection('Theme');
  if (!collection) throw new Error('This file has no collection named "Theme".');
  const modeIds = resolveModes(collection, spec, false, log);
  const { created, updated } = await writeVariables(collection, spec, modeIds, true);
  log.push(`Theme: ${updated} variables now hold generated values, ${created} added, in ${modeIds.filter(Boolean).length} modes`);
  return log;
}

figma.showUI(__html__, { width: 360, height: 330, themeColors: true });
figma.ui.postMessage({ type: 'info', collection: DATA[0].name, modes: DATA[0].modes, count: DATA[0].variables.length });
figma.ui.onmessage = async (msg) => {
  try {
    const log = msg.type === 'apply' ? await apply(DATA[0]) : await add(DATA[0]);
    figma.ui.postMessage({ type: 'done', log });
  } catch (e) {
    figma.ui.postMessage({ type: 'done', log: [`Import failed: ${e.message}`] });
  }
};
