import * as THREE from 'three';

const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),SOUTH=new THREE.Vector3(0,-1,0);
const SOUTH_DOME=new THREE.Quaternion(0,0,1,0);
const collarStart=THREE.MathUtils.degToRad(70),capStart=THREE.MathUtils.degToRad(80);
const collarY=Math.sin(collarStart),capY=Math.sin(capStart);
const discontinuityCos=Math.cos(THREE.MathUtils.degToRad(4));

// Geographic east and the shortest dome rotation each have a pole singularity.
// Carry their independent tangents with the walker inside a polar cap. A collar
// bounds the remaining yaw so returning to ordinary latitudes reproduces the art direction.
export class OutdoorFrame {
  constructor(){
    this.dome=new THREE.Quaternion();this.east=new THREE.Vector3();
    this._prevUp=new THREE.Vector3();this._domeX=new THREE.Vector3();
    this._axis=new THREE.Vector3();this._canonical=new THREE.Vector3();
    this._delta=new THREE.Quaternion();this._basis=new THREE.Matrix4();
  }

  update(up,revision,position){
    if(this._ready&&this.revision===revision&&this._prevUp.equals(up))return;
    const y=Math.abs(up.y);
    this.polar=y>collarY;
    if(!this.polar){
      this.dome.setFromUnitVectors(Y,this._canonical.copy(position).normalize());
      this.east.crossVectors(Y,up).normalize();
    }else{
      const previous=this._prevUp,delta=this._delta;
      // An explicit traversal reset (including save restore) or a discontinuous
      // hop starts at the same local frame regardless of the previous continent.
      if(!this._ready||revision!==this.revision||previous.dot(up)<discontinuityCos){
        this.east.crossVectors(X,up).normalize();
        if(up.y<0)this.dome.setFromUnitVectors(SOUTH,up).multiply(SOUTH_DOME);
      }else{
        delta.setFromUnitVectors(previous,up);
        this.east.applyQuaternion(delta);
        if(up.y<0)this.dome.premultiply(delta);
      }
      if(up.y>0)this.dome.setFromUnitVectors(Y,this._canonical.copy(position).normalize());
      if(y<capY){
        const weight=THREE.MathUtils.smoothstep(Math.asin(y),collarStart,capStart);
        this._limitYaw(this.east,this._canonical.crossVectors(Y,up).normalize(),up,Math.PI*weight);
        if(up.y<0){
          this._domeX.copy(X).applyQuaternion(this.dome);
          this._canonical.copy(X).applyQuaternion(delta.setFromUnitVectors(Y,up));
          this._limitYaw(this._domeX,this._canonical,up,Math.PI*weight);
          this.dome.setFromRotationMatrix(this._basis.makeBasis(this._domeX,up,this._axis.crossVectors(this._domeX,up)));
        }
      }
      this.east.projectOnPlane(up).normalize();this.dome.normalize();
    }
    this._ready=true;this.revision=revision;this._prevUp.copy(up);
  }

  _limitYaw(tangent,regular,up,limit){
    const angle=Math.atan2(this._axis.crossVectors(regular,tangent).dot(up),regular.dot(tangent));
    if(Math.abs(angle)>limit)tangent.copy(regular).applyAxisAngle(up,Math.sign(angle)*limit);
  }
}
