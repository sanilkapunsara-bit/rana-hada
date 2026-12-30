using UnityEngine;
namespace Monsoon {
[RequireComponent(typeof(CharacterController))]
public sealed class OperatorMotor : MonoBehaviour {
    public Camera view;
    public Animator animator;
    public Transform body;
    public float sensitivity = 1.9f, distance = 3.4f, stamina = 100, kick;
    public bool armed = true;
    public System.Action<float> fallDamage;
    CharacterController capsule;
    Vector3 velocity;
    float yaw, heading, pitch = 8, shoulder = 1, offset, eye = 1.64f, aim, vertical;
    int pose;
    bool exhausted, sprint;
    public bool aiming => armed && Input.GetMouseButton(1);
    void Awake() {
        capsule = GetComponent<CharacterController>();
        capsule.radius = .28f;
        capsule.stepOffset = .21f;
        capsule.slopeLimit = 46;
        SetPose(0);
    }
    void SetPose(int next) {
        float h = next == 0 ? 1.84f : next == 1 ? 1.27f : .64f;
        Vector3 p = transform.position;
        if (h > capsule.height && Physics.CheckCapsule(p + Vector3.up * (capsule.height - .26f),
            p + Vector3.up * (h - .26f), .25f, ~(1 << gameObject.layer), QueryTriggerInteraction.Ignore)) return;
        pose = next;
        capsule.height = h;
        capsule.center = Vector3.up * h * .5f;
    }
    void Update() {
        if (Time.timeScale == 0) return;
        float dt = Time.deltaTime;
        yaw += Input.GetAxisRaw("Mouse X") * sensitivity * (1-.5f*aim);
        pitch = Mathf.Clamp(pitch - Input.GetAxisRaw("Mouse Y") * sensitivity * (1-.5f*aim), -60, 72);
        if (!Input.GetKey(KeyCode.LeftAlt)) heading = yaw;
        if (Input.GetKeyDown(KeyCode.Q)) shoulder *= -1;
        if (Input.GetKeyDown(KeyCode.C)) SetPose(pose == 1 ? 0 : 1);
        if (Input.GetKeyDown(KeyCode.Z)) SetPose(pose == 2 ? 0 : 2);
        var facing = Quaternion.Euler(0,heading,0);
        transform.rotation = Quaternion.Slerp(transform.rotation, facing, 1-Mathf.Exp(-16*dt));
        var move = Vector3.ClampMagnitude(new Vector3(Input.GetAxisRaw("Horizontal"),0,Input.GetAxisRaw("Vertical")),1);
        exhausted = stamina < 1 || exhausted && stamina < 22;
        sprint = !exhausted && pose == 0 && move.z > 0 && !aiming && Input.GetKey(KeyCode.LeftShift);
        float speed = pose == 2 ? .95f : pose == 1 ? 2 : aiming ? 1.85f : sprint ? 8 : Input.GetKey(KeyCode.LeftControl) ? 1.6f : 4.35f;
        stamina = Mathf.Clamp(stamina + dt * (sprint ? -11 : 7),0,100);
        velocity = Vector3.Lerp(velocity, facing * move * speed, 1-Mathf.Exp(-dt*(capsule.isGrounded ? 14 : 3)));
        if (capsule.isGrounded) {
            vertical = -2;
            if (Input.GetKeyDown(KeyCode.Space) && stamina >= 10) {
                SetPose(0);
                if (pose == 0) { vertical = 6.6f; stamina -= 10; }
            }
        }
        vertical -= 19*dt;
        var hits = capsule.Move((velocity + Vector3.up * vertical)*dt);
        if ((hits & CollisionFlags.Above)!=0) vertical = Mathf.Min(0,vertical);
        if ((hits & CollisionFlags.Below)!=0 && vertical < -11) fallDamage?.Invoke((-vertical-11)*6);
        if (animator) {
            animator.SetFloat("Speed",velocity.magnitude,.09f,dt);
            animator.SetFloat("Stance",pose,.1f,dt);
            animator.SetLayerWeight(1,armed ? 1 : 0);
            animator.SetFloat("Aim",aim);
        }
        if (body) {
            body.localPosition = Vector3.Lerp(body.localPosition,Vector3.up*(pose==2?.23f:pose==1?.59f:.9f),dt*14);
            body.localRotation = Quaternion.Slerp(body.localRotation,Quaternion.Euler(pose==2?83:sprint?13:0,0,0),dt*12);
        }
    }
    void LateUpdate() {
        if (!view || Time.timeScale==0) return;
        float t = 1-Mathf.Exp(-Time.deltaTime*13);
        aim = Mathf.Lerp(aim,aiming?1:0,t);
        kick = Mathf.Lerp(kick,0,t);
        eye = Mathf.Lerp(eye,capsule.height*.88f,t);
        offset = Mathf.Lerp(offset,shoulder*Mathf.Lerp(.72f,.41f,aim),t);
        var rotation = Quaternion.Euler(pitch-kick,yaw,0);
        var pivot = transform.position + Vector3.up * eye;
        var boom = rotation * new Vector3(offset,.14f,-Mathf.Lerp(distance,.8f,aim));
        if (Physics.SphereCast(pivot,.15f,boom.normalized,out var hit,boom.magnitude,~(1<<gameObject.layer),QueryTriggerInteraction.Ignore))
            boom = boom.normalized * Mathf.Max(.02f,hit.distance-.05f);
        view.transform.SetPositionAndRotation(pivot+boom,rotation);
        view.fieldOfView = Mathf.Lerp(view.fieldOfView,aiming?36:sprint?69:61,t);
    }
}
}