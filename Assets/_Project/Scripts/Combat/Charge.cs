using UnityEngine;
namespace Monsoon {
public class Charge : MonoBehaviour {
    public RangeGame game;
    public WeaponSpec data;
    public int kind;
    public Vector3 velocity;
    public float fuse;
    void Update(){
        if(Time.timeScale==0)return;
        float dt=Time.deltaTime;
        if(kind==4){
            foreach(var hit in Physics.OverlapSphere(transform.position,4)){
                var enemy=hit.GetComponent<Sentry>();
                if(enemy && !enemy.target && enemy.health>0){Burst();return;}
            }
            return;
        }
        velocity+=Vector3.down*dt*(kind==3?1:13);
        if(Physics.SphereCast(transform.position,.09f,velocity.normalized,out var h,velocity.magnitude*dt+.02f,~4)){
            if(kind==3){Burst();return;}
            velocity=Vector3.Reflect(velocity,h.normal)*.32f;
        }else transform.position+=velocity*dt;
        fuse-=dt;
        if(fuse<=0)Burst();
    }
    void Burst(){
        foreach(var col in Physics.OverlapSphere(transform.position,data.range)){
            var actor=col.GetComponent<Sentry>();
            if(!actor && col.transform!=game.player.transform)continue;
            var v=col.bounds.center-transform.position;
            if(Physics.Raycast(transform.position,v,out var ob,v.magnitude,~4) && ob.collider!=col)continue;
            var damage=data.damage*Mathf.Clamp01(1-v.magnitude/data.range*.65f);
            if(actor)actor.Hit(damage);else game.Damage(damage);
        }
        game.Flash(transform.position,3,.27f);
        Destroy(gameObject);
    }
}
}