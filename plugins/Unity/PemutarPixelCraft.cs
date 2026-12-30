using UnityEngine;
using System;

[RequireComponent(typeof(SpriteRenderer))]
public sealed class PemutarPixelCraft : MonoBehaviour
{
    [Serializable] public class Kotak { public int x, y, w, h; }
    [Serializable] public class Bingkai { public Kotak frame; public float duration; }
    [Serializable] public class Atlas { public Bingkai[] frames; }

    public Texture2D tekstur;
    public TextAsset data;
    [Min(1)] public int pikselPerUnit = 32;
    private SpriteRenderer penampil;
    private Sprite[] potongan;
    private Bingkai[] bingkai;
    private float waktu;
    private int indeks;

    void Start()
    {
        penampil = GetComponent<SpriteRenderer>();
        if (!data || !tekstur) { enabled = false; return; }
        bingkai = JsonUtility.FromJson<Atlas>(data.text).frames;
        if (bingkai == null || bingkai.Length == 0) { enabled = false; return; }
        potongan = new Sprite[bingkai.Length];
        for (int i = 0; i < bingkai.Length; i++)
        {
            Kotak r = bingkai[i].frame;
            Rect area = new Rect(r.x, tekstur.height - r.y - r.h, r.w, r.h);
            potongan[i] = Sprite.Create(tekstur, area, Vector2.one * 0.5f, pikselPerUnit);
        }
        penampil.sprite = potongan[0];
    }

    void Update()
    {
        waktu += Time.deltaTime * 1000;
        while (waktu >= Mathf.Max(1, bingkai[indeks].duration))
        {
            waktu -= Mathf.Max(1, bingkai[indeks].duration);
            indeks = (indeks + 1) % potongan.Length;
        }
        penampil.sprite = potongan[indeks];
    }

    void OnDestroy()
    {
        if (potongan != null) foreach (Sprite s in potongan) Destroy(s);
    }
}
