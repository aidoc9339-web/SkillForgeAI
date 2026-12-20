#pragma once

#include "CoreMinimal.h"
#include "JsonObjectConverter.h"
#include "SkillForgeAI.generated.h"

USTRUCT(BlueprintType)
struct FSkillForgeAISkills
{
    GENERATED_BODY()
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    FString Id{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    FString Name{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    FString Effect{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    FString Color{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Damage{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double CooldownMs{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Mana{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Hits{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double IntervalMs{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double DelayMs{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double EndMs{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double LockMs{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Radius{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double X{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Y{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Targets{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double CritPct{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double CritMult{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double GrowthPct{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double AmpPct{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double AmpMs{};
};

USTRUCT(BlueprintType)
struct FSkillForgeAIRotations
{
    GENERATED_BODY()
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    FString Name{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    TArray<FString> Priority{};
};

USTRUCT(BlueprintType)
struct FSkillForgeAIData
{
    GENERATED_BODY()
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Version{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    TArray<FSkillForgeAISkills> Skills{};
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    TArray<FSkillForgeAIRotations> Rotations{};
};

namespace SkillForgeAI
{
    inline bool Parse(const FString& Text, FSkillForgeAIData& Data)
    {
        return FJsonObjectConverter::JsonObjectStringToUStruct(Text, &Data, 0, 0) && Data.Version == 1;
    }

    inline bool Write(const FSkillForgeAIData& Data, FString& Text)
    {
        return FJsonObjectConverter::UStructToJsonObjectString(Data, Text);
    }
}
