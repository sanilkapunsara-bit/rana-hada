using UnityEngine;
using UnityEngine.AI;
namespace Monsoon {
public class Sentry : MonoBehaviour {
    public RangeGame game;
    public bool target, moving;
    public float health = 100;
    NavMeshAgent agent;
    Vector3 home;
    float next, shot, stunned, wake;
    void Start(){
        home=transform.position;
        if(!target)agent=gameObject.AddComponent<NavMeshAgent>();
    }
    public void Hit(float damage){
        if(health<=0)return;
        health-=damage;
        stunned=Time.time+.16f;
        if(health>0)return;
        if(agent)agent.enabled=false;
        GetComponent<Collider>().enabled=false;
        transform.rotation=Quaternion.Euler(-90,0,0);
        wake=Time.time+(target?2:32);
    }
    void Update(){
        if(Time.timeScale==0)return;
        if(health<=0){
            if(Time.time<wake)return;
            health=target?36:100;
            transform.SetPositionAndRotation(home,Quaternion.identity);
            GetComponent<Collider>().enabled=true;
            if(agent)agent.enabled=true;
            return;
        }
        if(target){
            if(moving)transform.position=home+Vector3.right*Mathf.Sin(Time.time)*3;
            return;
        }
        if(!agent || !agent.isOnNavMesh)return;
        agent.isStopped=Time.time<stunned;
        if(agent.isStopped)return;
        Vector3 from=transform.position+Vector3.up*1.4f;
        Vector3 delta=game.player.transform.position+Vector3.up*.77f-from;
        if(delta.magnitude<31 && Physics.Raycast(from,delta,out var hit,32) && hit.transform==game.player.transform){
            if(delta.magnitude>15)agent.SetDestination(game.player.transform.position);
            else{
                agent.ResetPath();
                transform.rotation=Quaternion.LookRotation(Vector3.ProjectOnPlane(delta,Vector3.up));
                if(Time.time>shot){shot=Time.time+1.2f;game.Damage(8);}
            }
        }
        else if(Time.time>next){
            next=Time.time+6;
            if(NavMesh.SamplePosition(home+Random.insideUnitSphere*7,out var point,10,NavMesh.AllAreas))agent.SetDestination(point.position);
        }
    }
}
}