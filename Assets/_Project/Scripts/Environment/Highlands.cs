using System.Collections.Generic;
using UnityEngine;
using UnityEngine.AI;
namespace Monsoon {
public class Highlands : MonoBehaviour {
    readonly List<NavMeshBuildSource> sources = new List<NavMeshBuildSource>();
    readonly Dictionary<Color,Material> palette = new Dictionary<Color,Material>();
    NavMeshDataInstance nav;
    public GameObject Piece(string label,Vector3 pos,Vector3 size,Color color,bool solid=true,PrimitiveType kind=PrimitiveType.Cube){
        var obj=GameObject.CreatePrimitive(kind);
        obj.name=label;
        obj.transform.SetPositionAndRotation(pos,Quaternion.identity);
        obj.transform.localScale=size;
        if(!palette.TryGetValue(color,out var mat)){
            mat=new Material(Shader.Find("Standard")){color=color,enableInstancing=true};
            palette.Add(color,mat);
        }
        obj.GetComponent<Renderer>().sharedMaterial=mat;
        if(!solid){obj.GetComponent<Collider>().enabled=false;return obj;}
        if(pos.sqrMagnitude<120*120)
            sources.Add(new NavMeshBuildSource{shape=NavMeshBuildSourceShape.Box,size=size,transform=Matrix4x4.TRS(pos,Quaternion.identity,Vector3.one)});
        return obj;
    }
    public void Create(){
        var olive=new Color(.31f,.43f,.19f);
        Piece("Ground",Vector3.down,new Vector3(1000,2,1000),olive);
        Piece("Dirt",new Vector3(0,.006f,10),new Vector3(16,.01f,62),new Color(.57f,.43f,.28f),false);
        Piece("Road",new Vector3(14,.008f,0),new Vector3(7,.01f,998),Color.gray,false);
        for(int i=0;i<4;i++){
            Vector3 edge=Quaternion.Euler(0,i*90,0)*Vector3.forward*500;
            Piece("Border",edge,(i%2==0?new Vector3(1000,10,1):new Vector3(1,10,1000)),olive);
        }
        for(int z=-320;z<400;z+=110)for(int x=-320;x<400;x+=110){
            Vector3 origin=new Vector3(x-25,0,z);
            for(int i=-1;i<2;i+=2){
                Piece("Side",origin+new Vector3(i*4,1.5f,0),new Vector3(.18f,3,7),Color.grey);
                Piece("Door wall",origin+new Vector3(i*2.5f,1.5f,-3.5f),new Vector3(3,3,.18f),Color.grey);
            }
            Piece("Rear",origin+new Vector3(0,1.5f,3.5f),new Vector3(8,3,.18f),Color.grey);
            Piece("Roof",origin+Vector3.up*3,new Vector3(9,.2f,8),new Color(.45f,.19f,.10f));
        }
        for(int i=0;i<8;i++)Piece("Barrier",new Vector3(5+i*.78f,.6f,8),new Vector3(.77f,1.2f,.65f),Color.grey);
        Piece("Crawl tunnel",new Vector3(-4,1,2),new Vector3(2,.18f,5),Color.gray);
        for(int i=-1;i<=1;i+=2)Piece("Side",new Vector3(-4+i,.5f,2),new Vector3(.15f,1,5),Color.gray);
        var rand=new System.Random(203);
        for(int i=0;i<800;i++){
            var p=new Vector3(rand.Next(-480,480),0,rand.Next(-480,480));
            if(Mathf.Abs(p.x)<20 || Mathf.Abs(p.x+15)<6)continue;
            float tall=rand.Next(4,10);
            Piece("Trunk",p+Vector3.up*tall*.5f,new Vector3(.52f,tall,.52f),new Color(.28f,.19f,.11f));
            Piece("Canopy",p+Vector3.up*tall,new Vector3(6,4,6),olive*.68f,false,PrimitiveType.Sphere);
        }
        if(NavMesh.GetSettingsCount()>0){
            var data=NavMeshBuilder.BuildNavMeshData(NavMesh.GetSettingsByIndex(0),sources,new Bounds(Vector3.zero,new Vector3(216,24,216)),Vector3.zero,Quaternion.identity);
            if(data)nav=NavMesh.AddNavMeshData(data);
        }
        RenderSettings.fog=true;RenderSettings.fogColor=new Color(.72f,.84f,.87f);RenderSettings.fogDensity=.007f;
        RenderSettings.ambientMode=UnityEngine.Rendering.AmbientMode.Flat;RenderSettings.ambientLight=Color.gray;
    }
    void OnDestroy(){if(nav.valid)nav.Remove();foreach(var m in palette.Values)Destroy(m);}
}
}