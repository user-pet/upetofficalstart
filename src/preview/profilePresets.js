const KEY = "upet-workspace-preview-presets-v1";
const read = () => {
  try {
    return (
      JSON.parse(localStorage.getItem(KEY)) || {
        items: [],
        activePresetId: "",
        max: 5,
      }
    );
  } catch {
    return { items: [], activePresetId: "", max: 5 };
  }
};
export const listProfilePresets = async () => read();
export async function changeProfilePreset(action, { id, name } = {}) {
  const data = read();
  const profile = JSON.parse(localStorage.getItem("upet-workspace-preview-v1"));
  if (action === "create") {
    if (data.items.length >= 5)
      throw new Error("You can save up to five looks.");
    data.items.unshift({
      id: crypto.randomUUID(),
      name,
      preview: profile,
      updatedAt: Date.now(),
    });
  }
  const item = data.items.find((i) => i.id === id);
  if (["activate", "update", "rename"].includes(action) && !item)
    throw new Error("Saved look not found.");
  if (action === "rename") item.name = name;
  if (action === "update") {
    item.preview = profile;
    item.updatedAt = Date.now();
  }
  if (action === "delete") {
    data.items = data.items.filter((i) => i.id !== id);
    if (data.activePresetId === id) data.activePresetId = "";
  }
  if (action === "clearActive") data.activePresetId = "";
  if (action === "activate") data.activePresetId = id;
  localStorage.setItem(KEY, JSON.stringify(data));
  return action === "activate"
    ? { ...data, activatedProfile: item.preview }
    : data;
}
