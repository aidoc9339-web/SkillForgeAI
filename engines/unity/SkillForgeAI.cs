using System;
using UnityEngine;
#if UNITY_EDITOR
using UnityEditor;
using System.IO;
#endif

[CreateAssetMenu(menuName = "SkillForgeAI/Data")]
public class SkillForgeAI : ScriptableObject
{
    [Serializable] public class Skills {
        public string id;
        public string name;
        public string effect;
        public string color;
        public double damage;
        public double cooldownMs;
        public double mana;
        public double hits;
        public double intervalMs;
        public double delayMs;
        public double endMs;
        public double lockMs;
        public double radius;
        public double x;
        public double y;
        public double targets;
        public double critPct;
        public double critMult;
        public double growthPct;
        public double ampPct;
        public double ampMs;
    }
    [Serializable] public class Rotations {
        public string name;
        public string[] priority;
    }
    [Serializable] public class Data {
        public double version;
        public Skills[] skills;
        public Rotations[] rotations;
    }
    public Data data;
    public string ToJson() => JsonUtility.ToJson(data, true);

    public static Data Parse(string json) {
        Data lab = JsonUtility.FromJson<Data>(json);
        if (lab == null || lab.version != 1)
            throw new ArgumentException("Expected a v1 SkillForgeAI input");
        return lab;
    }

#if UNITY_EDITOR
    [MenuItem("Tools/SkillForgeAI/Import JSON as new asset")]
    public static void Import() {
        string path = EditorUtility.OpenFilePanel("Select validated specification", "", "json");
        if (path.Length == 0) return;
        Data parsed = Parse(File.ReadAllText(path));
        var asset = CreateInstance<SkillForgeAI>();
        asset.data = parsed;
        AssetDatabase.CreateAsset(asset, AssetDatabase.GenerateUniqueAssetPath("Assets/SkillForgeAI.asset"));
        AssetDatabase.SaveAssets();
        Selection.activeObject = asset;
    }
    [MenuItem("Tools/SkillForgeAI/Export selected specification")]
    public static void Export() {
        var asset = Selection.activeObject as SkillForgeAI;
        if (!asset) throw new ArgumentException("Select a SkillForgeAI asset");
        string path = EditorUtility.SaveFilePanel("Export specification", "", "spec", "json");
        if (path.Length > 0) File.WriteAllText(path, asset.ToJson());
    }
#endif
}
