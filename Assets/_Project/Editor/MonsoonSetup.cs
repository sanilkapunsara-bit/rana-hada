using System;
using System.IO;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEditor;
using UnityEditor.Animations;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using Monsoon;
using Object = UnityEngine.Object;

public static class MonsoonSetup {
    const string Root="Assets/_Project/";
    const string ScenePath=Root+"Scenes/TestingGround/Range.unity";
    const string Controller=Root+"Animations/Operator.controller";
    const string Prefab=Root+"Prefabs/Player/Operator.prefab";
    [InitializeOnLoadMethod]
    static void Register(){
        EditorApplication.delayCall+=()=>{
            if(!Application.isBatchMode && !EditorApplication.isPlayingOrWillChangePlaymode && !File.Exists(ScenePath) &&
                !SceneManager.GetActiveScene().isDirty)Generate();
        };
    }
    static Transform Bone(Transform parent,string name,float x,float y,float z){
        var o=new GameObject(name);o.layer=2;
        o.transform.SetParent(parent,false);o.transform.localPosition=new Vector3(x,y,z);return o.transform;
    }
    static Material Mat(string label,Color tint){
        string path=Root+"Materials/"+label+".mat";
        var mat=AssetDatabase.LoadAssetAtPath<Material>(path);
        if(!mat){mat=new Material(Shader.Find("Standard")){color=tint};AssetDatabase.CreateAsset(mat,path);}
        return mat;
    }
    static void Part(Transform parent,Material mat,float x,float y,float z,float w,float h,float d){
        var o=GameObject.CreatePrimitive(PrimitiveType.Cube);
        Object.DestroyImmediate(o.GetComponent<Collider>());
        o.layer=2;o.transform.SetParent(parent,false);o.transform.localPosition=new Vector3(x,y,z);
        o.transform.localScale=new Vector3(w,h,d);o.GetComponent<Renderer>().sharedMaterial=mat;
    }
    static AnimationClip Clip(string name,float amplitude,float bend,bool upper){
        string path=Root+"Animations/"+name+".anim";
        var clip=AssetDatabase.LoadAssetAtPath<AnimationClip>(path);
        if(clip)return clip;
        clip=new AnimationClip{name=name,frameRate=30};
        for(int side=-1;side<=1;side+=2){
            string bone="Hips/"+(upper?"Chest/Arm":"Leg")+(side<0?"L":"R");
            float a=amplitude*side;
            var curve=new AnimationCurve(new Keyframe(0,bend),new Keyframe(.2f,bend+a),new Keyframe(.4f,bend),new Keyframe(.6f,bend-a),new Keyframe(.8f,bend));
            AnimationUtility.SetEditorCurve(clip,EditorCurveBinding.FloatCurve(bone,typeof(Transform),"localEulerAnglesRaw.x"),curve);
        }
        var settings=AnimationUtility.GetAnimationClipSettings(clip);settings.loopTime=true;
        AnimationUtility.SetAnimationClipSettings(clip,settings);AssetDatabase.CreateAsset(clip,path);
        return clip;
    }
    static AnimatorController MakeAnimator(){
        var ac=AssetDatabase.LoadAssetAtPath<AnimatorController>(Controller);
        if(ac)return ac;
        ac=AnimatorController.CreateAnimatorControllerAtPath(Controller);
        foreach(string param in new[]{"Speed","Stance","Aim"})ac.AddParameter(param,AnimatorControllerParameterType.Float);
        ac.AddLayer("Upper body");
        for(int layer=0;layer<2;layer++){
            var tree=new BlendTree{name=layer==0?"Locomotion":"Ready to aim",blendParameter=layer==0?"Speed":"Aim",useAutomaticThresholds=false};
            AssetDatabase.AddObjectToAsset(tree,ac);
            if(layer==0){
                tree.blendType=BlendTreeType.FreeformCartesian2D;tree.blendParameterY="Stance";
                tree.AddChild(Clip("Idle",1,0,false),Vector2.zero);
                tree.AddChild(Clip("Walk",18,0,false),new Vector2(1.6f,0));
                tree.AddChild(Clip("Run",38,0,false),new Vector2(4.4f,0));
                tree.AddChild(Clip("Sprint",57,0,false),new Vector2(8,0));
                tree.AddChild(Clip("Crouch",1,-49,false),new Vector2(0,1));
                tree.AddChild(Clip("Sneak",19,-51,false),new Vector2(2,1));
                tree.AddChild(Clip("Prone",0,0,false),new Vector2(0,2));
                tree.AddChild(Clip("Crawl",11,0,false),new Vector2(1,2));
            }else{
                tree.AddChild(Clip("Ready",3,-58,true),0);
                tree.AddChild(Clip("Aim",1,-86,true),1);
            }
            var machine=ac.layers[layer].stateMachine;
            var state=machine.AddState(tree.name);state.motion=tree;machine.defaultState=state;
        }
        EditorUtility.SetDirty(ac);return ac;
    }
    [MenuItem("Rana Hada/Generate testing ground")]
    public static void Generate(){
        if(!Application.isBatchMode && !EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())return;
        var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        var green=Mat("Olive",new Color(.22f,.3f,.14f));var black=Mat("Black",new Color(.09f,.11f,.08f));
        var root=Bone(null,"Operator",0,.1f,0);
        var hips=Bone(root,"Hips",0,.9f,0);var chest=Bone(hips,"Chest",0,.08f,0);
        Part(chest,green,0,.26f,0,.46f,.56f,.32f);Part(chest,black,0,.29f,-.19f,.39f,.49f,.21f);
        Part(chest,black,0,.65f,0,.27f,.26f,.28f);Part(chest,green,0,.79f,0,.336f,.13f,.35f);
        for(int i=-1;i<=1;i+=2){
            string suffix=i<0?"L":"R";
            Part(Bone(hips,"Leg"+suffix,.13f*i,0,0),green,0,-.435f,0,.2f,.87f,.22f);
            Part(Bone(chest,"Arm"+suffix,.279f*i,.42f,0),green,0,-.267f,0,.143f,.61f,.164f);
        }
        var grip=Bone(chest,"Grip",.19f,.36f,.22f);
        for(int i=0;i<6;i++){
            var source=AssetDatabase.LoadAssetAtPath<GameObject>(Root+"Prefabs/Weapons/Slot"+i+".prefab");
            var weapon=Object.Instantiate(source,grip,false);
            foreach(var r in weapon.GetComponentsInChildren<Renderer>())r.sharedMaterial=black;
            weapon.SetActive(i==0);
        }
        var motor=root.gameObject.AddComponent<OperatorMotor>();motor.body=hips;
        motor.animator=root.gameObject.AddComponent<Animator>();motor.animator.runtimeAnimatorController=MakeAnimator();
        PrefabUtility.SaveAsPrefabAssetAndConnect(root.gameObject,Prefab,InteractionMode.AutomatedAction);
        var game=new GameObject("Rana Hada").AddComponent<RangeGame>();
        game.player=motor;game.grip=grip;game.models=new GameObject[6];game.gear=new WeaponSpec[6];
        for(int i=0;i<6;i++){
            game.gear[i]=AssetDatabase.LoadAssetAtPath<WeaponSpec>(Root+"ScriptableObjects/Weapons/Slot"+i+".asset");
            game.models[i]=grip.GetChild(i).gameObject;
        }
        motor.view=new GameObject("Main Camera").AddComponent<Camera>();motor.view.tag="MainCamera";
        motor.view.nearClipPlane=.04f;motor.view.transform.position=new Vector3(.72f,1.79f,-3.4f);
        motor.view.backgroundColor=new Color(.64f,.8f,.93f);motor.view.clearFlags=CameraClearFlags.SolidColor;
        motor.view.gameObject.AddComponent<AudioListener>();
        PrefabUtility.RecordPrefabInstancePropertyModifications(motor);
        game.sun=new GameObject("Sun").AddComponent<Light>();game.sun.type=LightType.Directional;game.sun.shadows=LightShadows.Soft;
        game.sun.transform.rotation=Quaternion.Euler(37,-43,0);
        EditorSceneManager.SaveScene(scene,ScenePath);
        EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(ScenePath,true)};
        AssetDatabase.SaveAssets();
    }
    [MenuItem("Rana Hada/Build Web into docs (unity subfolder)")]
    public static void Web(){
        if(!File.Exists(ScenePath))Generate();
        PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.decompressionFallback=false;
        PlayerSettings.WebGL.template="PROJECT:RanaHada";
        PlayerSettings.runInBackground=false;
        Build(BuildTarget.WebGL,"docs/unity");
        Directory.CreateDirectory("docs/unity/StreamingAssets");
        File.WriteAllText("docs/.nojekyll","");
    }
    [MenuItem("Rana Hada/Build Windows x64")]
    public static void Windows(){
        if(!File.Exists(ScenePath))Generate();
        Directory.CreateDirectory("Builds/Windows");
        Build(BuildTarget.StandaloneWindows64,"Builds/Windows/RanaHada.exe");
    }
    static void Build(BuildTarget target,string output){
        PlayerSettings.productName="Rana Hada";
        PlayerSettings.bundleVersion="0.2.0";
        var report=BuildPipeline.BuildPlayer(new[]{ScenePath},output,target,BuildOptions.None);
        if(report.summary.result!=BuildResult.Succeeded)throw new Exception("Build failed. Check the Unity Console.");
    }
}