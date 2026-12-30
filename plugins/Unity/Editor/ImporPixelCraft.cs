using UnityEngine;
using UnityEditor;
using System;
using System.IO;
using System.Collections.Generic;

public class ImporPixelCraft : AssetPostprocessor
{
    static void OnPostprocessAllAssets(string[] masuk,string[] hapus,string[] geser,string[] asal)
    {
        var folder = new HashSet<string>();
        foreach(string path in masuk){
            string dir=Path.GetDirectoryName(path).Replace('\\','/');
            if((path.EndsWith("/atlas.png")||path.EndsWith("/atlas.json"))&&File.Exists(dir+"/pixelcraft.txt"))folder.Add(dir);
        }
        foreach(string dir in folder)EditorApplication.delayCall+=()=>Buat(dir);
    }

    [MenuItem("Assets/PixelCraft/Impor atlas")]
    static void Pilih(){
        var path=AssetDatabase.GetAssetPath(Selection.activeObject);
        Buat(Directory.Exists(path)?path:Path.GetDirectoryName(path).Replace('\\','/'));
    }

    public static void Buat(string dir)
    {
        var data=AssetDatabase.LoadAssetAtPath<TextAsset>(dir+"/atlas.json");
        var tekstur=AssetDatabase.LoadAssetAtPath<Texture2D>(dir+"/atlas.png");
        if(!data||!tekstur)return;
        var impor=(TextureImporter)AssetImporter.GetAtPath(dir+"/atlas.png");
        if(impor.filterMode!=FilterMode.Point||impor.mipmapEnabled||impor.textureCompression!=TextureImporterCompression.Uncompressed){
            impor.filterMode=FilterMode.Point;
            impor.mipmapEnabled=false;
            impor.textureCompression=TextureImporterCompression.Uncompressed;
            impor.maxTextureSize=16384;
            impor.npotScale=TextureImporterNPOTScale.None;
            impor.SaveAndReimport();
            tekstur=AssetDatabase.LoadAssetAtPath<Texture2D>(dir+"/atlas.png");
        }
        var atlas=JsonUtility.FromJson<PemutarPixelCraft.Atlas>(data.text);
        var potongan=new Sprite[atlas.frames.Length];
        for(int i=0;i<potongan.Length;i++){
            var path=dir+"/sel_"+i+".asset";
            var s=PemutarPixelCraft.Iris(tekstur,atlas.frames[i],32);
            s.name="sel_"+i;
            var lama=AssetDatabase.LoadAssetAtPath<Sprite>(path);
            if(lama){EditorUtility.CopySerialized(s,lama);UnityEngine.Object.DestroyImmediate(s);potongan[i]=lama;}
            else{AssetDatabase.CreateAsset(s,path);potongan[i]=s;}
        }
        int nomor=0;
        foreach(var k in atlas.clips){
            var path=dir+"/klip_"+nomor+++".anim";
            var klip=AssetDatabase.LoadAssetAtPath<AnimationClip>(path);
            if(!klip){klip=new AnimationClip();AssetDatabase.CreateAsset(klip,path);}
            klip.name=k.name;
            klip.frameRate=1000;
            var pengaturan=AnimationUtility.GetAnimationClipSettings(klip);
            pengaturan.loopTime=k.loop;
            AnimationUtility.SetAnimationClipSettings(klip,pengaturan);
            var kunci=new List<ObjectReferenceKeyframe>();
            float waktu=0;
            foreach(var i in k.indices){
                kunci.Add(new ObjectReferenceKeyframe{time=waktu,value=potongan[i]});
                waktu+=atlas.frames[i].duration/1000f;
            }
            kunci.Add(new ObjectReferenceKeyframe{time=waktu,value=potongan[k.indices[k.indices.Length-1]]});
            AnimationUtility.SetObjectReferenceCurve(klip,EditorCurveBinding.PPtrCurve("",typeof(SpriteRenderer),"m_Sprite"),kunci.ToArray());
        }
        var o=new GameObject("PixelCraft");
        var pemutar=o.AddComponent<PemutarPixelCraft>();
        pemutar.data=data;pemutar.tekstur=tekstur;pemutar.potongan=potongan;
        var renderer=o.GetComponent<SpriteRenderer>();
        renderer.sprite=potongan[0];
        var shader=Shader.Find("Universal Render Pipeline/2D/Sprite-Lit-Default");
        if(shader!=null){
            var path=dir+"/cahaya.mat";
            var mat=AssetDatabase.LoadAssetAtPath<Material>(path);
            if(!mat){mat=new Material(shader);AssetDatabase.CreateAsset(mat,path);}
            mat.SetTexture("_NormalMap",AssetDatabase.LoadAssetAtPath<Texture2D>(dir+"/normal.png"));
            mat.SetTexture("_MaskTex",AssetDatabase.LoadAssetAtPath<Texture2D>(dir+"/spekular.png"));
            renderer.sharedMaterial=mat;
        }
        PrefabUtility.SaveAsPrefabAsset(o,dir+"/PixelCraft.prefab");
        UnityEngine.Object.DestroyImmediate(o);
        AssetDatabase.SaveAssets();
    }
}
