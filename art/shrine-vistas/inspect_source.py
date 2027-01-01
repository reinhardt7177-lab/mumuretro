"""Reopen the editable gardens in Blender. Does not save or change a .blend."""
import bpy,json,sys,pathlib,hashlib,math

def inspect(theme):
    c=bpy.data.collections[theme+' | Hanging gardens']
    placed=list(c.objects)
    shapes={item.data for item in placed if item.type=='MESH'}
    for obj in placed:
        assert obj.type=='MESH' and all(math.isfinite(v) for row in obj.matrix_world for v in row)
        assert obj.data.color_attributes.get('Glaze') and obj.data.uv_layers.get('Finish'),obj.name
        assert len(obj.data.polygons)>0 and len(obj.data.vertices)>0,obj.name
        assert not obj.data.library and 'stations' not in obj,obj.name
    def copies(name):
        base=c.objects.get(theme+'_'+name)
        return 0 if base is None else sum(obj.data==base.data for obj in placed)
    assert copies('Lustre')==30 and copies('Home')==1,theme
    assert copies('Pearl')==(64 if theme=='shadow' else 0)
    if theme=='shadow':
        assert copies('Wisteria')==10 and copies('Cascade')==14
        for name in ['OpticFoot','Speculum','Oculus','LightCase','ProjectionFrame','Witness',
                     'CompassWheel','BeaconCap','SurveyStand','Trolley','Track','NightWatch']:
            assert copies(name)==1,name
    return dict(objects=len(placed),meshes=len(shapes),lamps=copies('Lustre'),
                pearl=copies('Pearl'),home=copies('Home'))

data={'version':bpy.app.version_string,
      'sha256':hashlib.sha256(pathlib.Path(bpy.data.filepath).read_bytes()).hexdigest(),
      'collections':{key:inspect(key) for key in ('shadow','sift','strata','water')}}
print('PASS',json.dumps(data))
if '--' in sys.argv:
    target=pathlib.Path(sys.argv[sys.argv.index('--')+1])
    assert target.suffix=='.json'
    target.write_text(json.dumps(data,indent=2)+'\n',encoding='utf-8')
