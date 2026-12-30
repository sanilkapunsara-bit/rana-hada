using UnityEngine;
namespace Monsoon {
[CreateAssetMenu(menuName="Rana Hada/Weapon")]
public class WeaponSpec : ScriptableObject {
    public string title;
    public int capacity, reserve;
    public float delay, damage, range, spread, kick, reload;
}
}