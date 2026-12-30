using UnityEditor;
using UnityEngine;
using System;

public static class UjiPixelCraft {
    public static void Periksa(){
        ImporPixelCraft.Buat("Assets/Nami");
        var prefab=AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Nami/PixelCraft.prefab");
        var klip=AssetDatabase.LoadAssetAtPath<AnimationClip>("Assets/Nami/klip_1.anim");
        if(!prefab||!klip||klip.length<.5f)throw new Exception("Klip atau prefab tidak cocok");
        var o=UnityEngine.Object.Instantiate(prefab);
        var p=o.GetComponent<PemutarPixelCraft>();
        if(p.potongan.Length!=8||!p.potongan[7])throw new Exception("Irisan sprite");
        bool dipicu=false;
        p.Peristiwa+=(k,v)=>{if(k=="Mulai")dipicu=true;};
        o.SendMessage("Start");
        if(!dipicu||!o.transform.Find("Socket_Sirip")||!o.transform.Find("Hitbox_Badan").GetComponent<BoxCollider2D>())throw new Exception("Penanda");
        p.Putar("Renang");
        if(o.GetComponent<SpriteRenderer>().sprite!=p.potongan[1])throw new Exception("Urutan klip");
        UnityEngine.Object.DestroyImmediate(o);
        Debug.Log("PIXELCRAFT_UNITY_LULUS");
    }
}
