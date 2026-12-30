using UnityEngine;
namespace Monsoon {
public sealed class RangeGame : MonoBehaviour {
    public OperatorMotor player;
    public WeaponSpec[] gear;
    public Transform grip;
    public GameObject[] models;
    public Light sun;
    Highlands terrain;
    int slot, previous;
    readonly int[] rounds=new int[6],spare=new int[6];
    readonly GameObject[] drops=new GameObject[6];
    float hp=100, next, reload, protect=4, dead, hit;
    bool auto=true, paused, inventory;
    Vector3 checkpoint;
    AudioSource audioSource;
    AudioClip shot;
    GameObject kit;
    void Start(){
        terrain=gameObject.AddComponent<Highlands>();
        terrain.Create();
        Application.targetFrameRate=60;
        checkpoint=new Vector3(PlayerPrefs.GetFloat("cx"),0,PlayerPrefs.GetFloat("cz"));
        Spawn();
        player.fallDamage=Damage;
        Supply();
        Equip(0);
        kit=terrain.Piece("Supply",new Vector3(2,.28f,2),new Vector3(.9f,.56f,.65f),Color.green,false);
        for(int i=0;i<9;i++){
            bool dummy=i<3;
            var point=dummy?new Vector3((i-1)*4,0,14+i*4):new Vector3(i%2==0?6:-5,0,30+(i-3)*11);
            var root=new GameObject(dummy?"Training target":"Sentry");
            root.transform.position=point;
            var col=root.AddComponent<CapsuleCollider>();col.height=1.9f;col.radius=.38f;col.center=Vector3.up*.95f;
            var ai=root.AddComponent<Sentry>();ai.game=this;ai.target=dummy;ai.moving=i==2;ai.health=dummy?36:100;
            var model=terrain.Piece(root.name,point+Vector3.up,new Vector3(.65f,1.63f,.43f),dummy?Color.white:new Color(.54f,.19f,.1f),false);
            model.transform.SetParent(root.transform);
            var head=terrain.Piece("Marker",point+Vector3.up*(dummy?1.3f:1.81f)+Vector3.back*.2f,Vector3.one*.38f,dummy?Color.red:Color.black,false,PrimitiveType.Sphere);
            head.transform.SetParent(root.transform);
        }
        audioSource=gameObject.AddComponent<AudioSource>();
        var samples=new float[6400];
        for(int j=0;j<samples.Length;j++)samples[j]=Random.Range(-.61f,.61f)*Mathf.Exp(-j/1050f);
        shot=AudioClip.Create("Shot",samples.Length,1,24000,false);shot.SetData(samples,0);
        Pause(false);
    }
    void Equip(int i){
        if(i>=0 && drops[i])return;
        if(slot>=0)previous=slot;
        slot=i;reload=0;player.armed=i>=0;
        for(int n=0;n<6;n++)models[n].SetActive(i==n);
    }
    void Supply(){
        hp=100;
        for(int i=0;i<6;i++){rounds[i]=gear[i].capacity;spare[i]=gear[i].reserve;}
    }
    void Spawn(){
        var cc=player.GetComponent<CharacterController>();
        cc.enabled=false;player.transform.position=checkpoint+Vector3.up*.1f;cc.enabled=true;
        player.enabled=true;hp=100;dead=0;protect=Time.time+4;
    }
    public void Damage(float amount){
        if(Time.time<protect||dead>0)return;
        hp=Mathf.Max(0,hp-amount);
        if(hp<=0){dead=Time.time+3;player.enabled=false;}
    }
    public void Flash(Vector3 p,float size,float duration){
        var fx=terrain.Piece("Flash",p,Vector3.one*size,new Color(1,.54f,.04f),false,PrimitiveType.Sphere);
        Destroy(fx,duration);
    }
    void Fire(int i){
        if(i<0||reload>0||Time.time<next||rounds[i]<=0||Input.GetKey(KeyCode.LeftAlt))return;
        var gun=gear[i];
        var cam=player.view.transform;
        var ray=cam.forward+Random.insideUnitSphere*gun.spread*(player.aiming?.24f:1);
        int mask=~4;
        var end=Physics.Raycast(cam.position,ray,out var hit,180,mask)?hit.point:cam.position+ray*180;
        var from=player.transform.position+Vector3.up*player.GetComponent<CharacterController>().height*.73f;
        var dir=(end-from).normalized;
        if(i==4&&Physics.Raycast(from,player.transform.forward,1.5f,mask))return;
        rounds[i]--;next=Time.time+gun.delay;player.kick+=gun.kick*57;
        if(i<3){
            audioSource.PlayOneShot(shot);
            Flash(from+dir*.66f,.13f,.048f);
            if(Physics.Raycast(from,dir,out var impact,gun.range,mask)){
                var actor=impact.collider.GetComponent<Sentry>();
                if(actor){actor.Hit(gun.damage);this.hit=Time.time+.18f;}
                Flash(impact.point,.09f,.12f);
            }
            return;
        }
        var start=i==4?player.transform.position+player.transform.forward*1.35f+Vector3.up*.15f:from;
        var obj=terrain.Piece(gun.title,start,Vector3.one*.22f,Color.black,false,PrimitiveType.Sphere);
        var charge=obj.AddComponent<Charge>();charge.kind=i;charge.data=gun;charge.game=this;
        charge.velocity=dir*(i==3?46:16)+(i==5?Vector3.up*5:Vector3.zero);charge.fuse=i==3?4:2.6f;
    }
    void Pause(bool value){
        paused=value;Time.timeScale=value?0:1;
        Cursor.lockState=value?CursorLockMode.None:CursorLockMode.Locked;
        Cursor.visible=value;
        if(!value)inventory=false;
    }
    void OnApplicationFocus(bool hasFocus){if(!hasFocus)Pause(true);}
    void Update(){
        if(Input.GetKeyDown(KeyCode.Escape))Pause(!paused);
        if(Input.GetKeyDown(KeyCode.Tab)){inventory=!paused;Pause(!paused);}
        if(paused)return;
        sun.transform.rotation=Quaternion.Euler(37+Time.time*.55f,-43,0);
        if(dead>0){if(Time.time>=dead)Spawn();return;}
        for(int i=0;i<6;i++)if(Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha1+i)))Equip(i);
        if(Input.GetKeyDown(KeyCode.H))Equip(slot<0?previous:-1);
        if(Input.GetKeyDown(KeyCode.B))auto=!auto;
        if(Input.GetKeyDown(KeyCode.X)&&slot>=0){
            drops[slot]=Instantiate(models[slot],player.transform.position+Vector3.up*.26f,Quaternion.identity);
            Equip(-1);
        }
        if(Input.GetKeyDown(KeyCode.F)){
            if(Vector3.Distance(kit.transform.position,player.transform.position)<2.3f){
                Supply();checkpoint=player.transform.position;
                PlayerPrefs.SetFloat("cx",checkpoint.x);PlayerPrefs.SetFloat("cz",checkpoint.z);PlayerPrefs.Save();
            }
            for(int i=0;i<6;i++)if(drops[i]&&Vector3.Distance(drops[i].transform.position,player.transform.position)<2){
                Destroy(drops[i]);drops[i]=null;Equip(i);break;
            }
        }
        if(Input.GetKeyDown(KeyCode.G))Fire(5);
        if(slot<0)return;
        if(Input.GetKeyDown(KeyCode.R)&&reload==0&&spare[slot]>0&&rounds[slot]<gear[slot].capacity)reload=Time.time+gear[slot].reload;
        if(reload>0&&Time.time>=reload){
            int n=Mathf.Min(spare[slot],gear[slot].capacity-rounds[slot]);
            rounds[slot]+=n;spare[slot]-=n;reload=0;
        }
        if(Input.GetMouseButtonDown(0)||Input.GetMouseButton(0)&&slot<3&&(auto||slot==2))Fire(slot);
    }
    void OnGUI(){
        if(!player||models==null||models.Length<6)return;
        float w=Screen.width,h=Screen.height;
        GUI.Box(new Rect(18,h-70,240,54),$"HEALTH  {hp:0}     STAMINA  {player.stamina:0}\n{1/Mathf.Max(.001f,Time.unscaledDeltaTime):0} FPS");
        GUI.Box(new Rect(w-258,h-70,240,54),(slot<0?"Unarmed":gear[slot].title+"  "+(reload>0?"Reloading":rounds[slot]+" / "+spare[slot]))+"\nGrenades  "+rounds[5]);
        GUI.Label(new Rect(w*.5f-4,h*.5f-10,36,24),Time.time<hit?"X":"+");
        if(dead>0)GUI.Label(new Rect(w/2-60,h/2-60,160,45),"Redeploying...");
        if(!paused)return;
        GUILayout.BeginArea(new Rect(w/2-155,h/2-170,310,340),GUI.skin.box);
        GUILayout.Label(inventory?"INVENTORY":"RANA HADA");
        if(inventory){
            for(int i=0;i<6;i++)if(GUILayout.Button(gear[i].title+"   "+rounds[i]+" / "+spare[i])){Equip(i);Pause(false);}
        }else{
            GUILayout.Label("Mouse sensitivity");player.sensitivity=GUILayout.HorizontalSlider(player.sensitivity,.3f,5);
            GUILayout.Label("Camera distance");player.distance=GUILayout.HorizontalSlider(player.distance,1.8f,6);
            if(GUILayout.Button("Graphics  /  "+QualitySettings.names[QualitySettings.GetQualityLevel()]))QualitySettings.SetQualityLevel((QualitySettings.GetQualityLevel()+1)%QualitySettings.names.Length);
        }
        if(GUILayout.Button("Resume"))Pause(false);
        GUILayout.EndArea();
    }
}
}