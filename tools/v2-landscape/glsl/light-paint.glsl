vec2 shadowUV=(dayPoint.xz+dayPoint.y*vec2(.68,-.51))*.0069+sunTime*vec2(.0027,-.0013);
       float cover=smoothstep(.46,.71,texture2D(passingSky,shadowUV).r);
       vec3 axis=(vec4(normal,0.)*viewMatrix).xyz;
       float light=dot(axis,vec3(-.48,.75,.46));
       float band=smoothstep(-.08,.025,light)*.48+smoothstep(.44,.54,light)*.52;
       vec2 paper=vec2(dayPoint.x+.57*dayPoint.z,dayPoint.y-.49*dayPoint.z);
       float stroke=texture2D(passingSky,paper*vec2(.114,.082)).b;
       vec3 wash=mix(vec3(.82,.94,1.102),vec3(1.17,1.103,.979),band);
       outgoingLight*=wash*(.921+.16*stroke)*mix(vec3(1.),vec3(.7,.805,.957),cover);
       outgoingLight+=vec3(.006,.011,.024)*(1.-band);
       #include <opaque_fragment>
