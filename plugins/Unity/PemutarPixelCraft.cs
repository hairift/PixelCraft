using UnityEngine;
using System;
using System.Collections.Generic;

[RequireComponent(typeof(SpriteRenderer))]
public sealed class PemutarPixelCraft : MonoBehaviour
{
    [Serializable] public class Kotak { public int x, y, w, h; }
    [Serializable] public class Tanda { public string jenis,nama,nilai; public float x,y,w,h,sudut; }
    [Serializable] public class Bingkai { public Kotak frame; public float duration; public Tanda[] markers; }
    [Serializable] public class Klip { public string name; public int[] indices; public bool loop; }
    [Serializable] public class Atlas { public Bingkai[] frames; public Klip[] clips; }
    public Texture2D tekstur;
    public TextAsset data;
    [Min(1)] public int pikselPerUnit = 32;
    public Sprite[] potongan;
    public event Action<string,string> Peristiwa;
    private Atlas atlas;
    private Klip klip;
    private float waktu;
    private int indeks;
    private bool dinamis;
    private readonly Dictionary<string,GameObject> simpul = new Dictionary<string,GameObject>();

    public static Sprite Iris(Texture2D gambar,Bingkai b,int skala)
    {
        var r=b.frame;
        var pivot=Vector2.one*.5f;
        var batas=Vector4.zero;
        foreach(var a in b.markers??Array.Empty<Tanda>()){
            if(a.jenis=="Pivot") pivot=new Vector2(a.x/r.w,1-a.y/r.h);
            if(a.jenis=="9-slice") batas=new Vector4(a.x,r.h-a.y-a.h,r.w-a.x-a.w,a.y);
        }
        return Sprite.Create(gambar,new Rect(r.x,gambar.height-r.y-r.h,r.w,r.h),pivot,skala,0,SpriteMeshType.FullRect,batas);
    }
    void Start()
    {
        if(!tekstur || !data){enabled=false;return;}
        atlas=JsonUtility.FromJson<Atlas>(data.text);
        if(atlas.clips==null) atlas.clips=new[]{new Klip{name="default",indices=Array.ConvertAll(atlas.frames,f=>Array.IndexOf(atlas.frames,f)),loop=true}};
        if(potongan==null||potongan.Length!=atlas.frames.Length){
            dinamis=true;
            potongan=Array.ConvertAll(atlas.frames,b=>Iris(tekstur,b,pikselPerUnit));
        }
        Putar("default");
    }
    public void Putar(string nama){
        klip=Array.Find(atlas.clips,k=>k.name==nama);
        if(klip==null)throw new ArgumentException(nama);
        indeks=0;waktu=0;enabled=true;Tampil();
    }
    void Tampil(){
        int i=klip.indices[indeks];
        var gambar=potongan[i];
        GetComponent<SpriteRenderer>().sprite=gambar;
        foreach(var o in simpul.Values)o.SetActive(false);
        foreach(var a in atlas.frames[i].markers??Array.Empty<Tanda>()){
            if(a.jenis=="Event"){Peristiwa?.Invoke(a.nama,a.nilai);continue;}
            if(a.jenis!="Socket"&&a.jenis!="Hitbox"&&a.jenis!="Hurtbox")continue;
            var id=a.jenis+"_"+a.nama;
            bool kotak=a.jenis!="Socket";
            if(!simpul.TryGetValue(id,out var o)){
                o=new GameObject(id);
                o.transform.SetParent(transform,false);
                if(kotak)o.AddComponent<BoxCollider2D>().isTrigger=true;
                simpul.Add(id,o);
            }
            o.SetActive(true);
            var titik=new Vector2(a.x,gambar.rect.height-a.y)-gambar.pivot;
            if(kotak){
                o.GetComponent<BoxCollider2D>().size=new Vector2(a.w,a.h)/pikselPerUnit;
                titik+=new Vector2(a.w,-a.h)*.5f;
            }
            o.transform.localPosition=titik/pikselPerUnit;
            o.transform.localRotation=Quaternion.Euler(0,0,-a.sudut);
        }
    }
    void Update(){
        waktu+=Time.deltaTime*1000;
        while(waktu>=Mathf.Max(1,atlas.frames[klip.indices[indeks]].duration)){
            waktu-=Mathf.Max(1,atlas.frames[klip.indices[indeks]].duration);
            if(++indeks==klip.indices.Length){
                if(!klip.loop){enabled=false;return;}
                indeks=0;
            }
            Tampil();
        }
    }
    void OnDestroy(){if(dinamis)foreach(var s in potongan)Destroy(s);}
}
