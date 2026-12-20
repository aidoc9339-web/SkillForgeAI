# SkillForge AI · Engine data exchange

저장한 입력 JSON을 사용하세요. 보고서 파일과 형식이 다릅니다. 가져오기 전과 내보낸 후에 CLI로 다시 검증하세요. 아래 어댑터는 데이터 교환용입니다. 전투 코드와 화면 캡처는 게임 프로젝트에서 연결합니다.

Start with a validated [input file](../examples/input.json). Keep a backup. These adapters translate configuration data. They do not implement combat, capture a running game or execute the analysis in the engine.

### Unity 6

Copy [SkillForgeAI.cs](unity/SkillForgeAI.cs) anywhere under Assets outside Editor. Open **Tools → SkillForgeAI → Import JSON as new asset**. Edit the ScriptableObject's data field. Select the asset and use **Export selected specification**. Check integer fields after editing. Import validates the version only.

### Godot 4.4

Copy both [GDScript files](godot/) and place the input at res://SkillForgeAI.json. Let Godot register the class. Run transfer_SkillForgeAI.gd from the script editor via File → Run. Edit and save the new .tres resource. Set IMPORT to false and run the transfer script to write a new JSON. Set fresh paths for future transfers.

### Unreal Engine 5.8

Add [SkillForgeAI.h](unreal/SkillForgeAI.h) to a C++ module. Include Core, CoreUObject, Engine, Json and JsonUtilities in PublicDependencyModuleNames in its Build.cs. Build the editor target. Include the header and pass the validated JSON string into the converter.

```cpp
FSkillForgeAIData Model;
FString Output;
if (SkillForgeAI::Parse(InputJson, Model))
{
    SkillForgeAI::Write(Model, Output);
}
```

The reflected fields can be exposed to Blueprint via the host module. Validate the exported JSON in the CLI after any edits. Required fields may be defaulted by engine serializers.
