"""Local-only diffusion worker. Models execute in an isolated, short-lived process."""
import json,sys,os,inspect
from pathlib import Path

def emit(**data):print(json.dumps(data),flush=True)
def main(job):
 action=job['action']
 if action=='download':
  from huggingface_hub import snapshot_download
  emit(stage='download',message='Downloading model files. You can leave this page open or keep browsing.')
  snapshot_download(repo_id=job['repo'],revision=job['revision'],local_dir=job['modelDir'],allow_patterns=job['files'])
  emit(stage='complete',message='Model installed on this computer.');return
 os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1'
 import torch
 from diffusers import DiffusionPipeline,AutoPipelineForImage2Image,LTXImageToVideoPipeline,LTXConditionPipeline
 from diffusers.utils import export_to_video
 device=job.get('device') or ('cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu')
 dtype=torch.float32 if device=='cpu' else torch.float16
 emit(stage='loading',message=f'Loading your model on {device.upper()}.',device=device)
 references=job.get('referencePaths') or ([job['referencePath']] if job.get('referencePath') else [])
 reference=references[0] if references else None
 pipeline=AutoPipelineForImage2Image if reference and job.get('referenceMode')=='image-to-image' else LTXConditionPipeline if len(references)>1 else LTXImageToVideoPipeline if reference and job.get('referenceMode')=='image-to-video' else DiffusionPipeline
 pipe=pipeline.from_pretrained(job['modelDir'],torch_dtype=dtype,local_files_only=True,trust_remote_code=False)
 if device=='cuda':pipe.enable_model_cpu_offload()
 else:pipe.to(device)
 if hasattr(pipe,'enable_attention_slicing'):pipe.enable_attention_slicing('max')
 if hasattr(pipe,'unet') and hasattr(pipe.unet,'enable_forward_chunking'):pipe.unet.enable_forward_chunking(chunk_size=1,dim=1)
 if hasattr(pipe,'vae'):
  if hasattr(pipe.vae,'enable_slicing'):pipe.vae.enable_slicing()
  if hasattr(pipe.vae,'enable_tiling'):pipe.vae.enable_tiling()
 args=dict(prompt=job['prompt'],num_inference_steps=job['steps'],generator=torch.Generator(device='cpu').manual_seed(job['seed']))
 sig=inspect.signature(pipe.__call__).parameters
 if reference:
  from PIL import Image,ImageOps
  images=[]
  for filename in references:
   with Image.open(filename) as source:image=ImageOps.exif_transpose(source).convert('RGB')
   images.append(ImageOps.fit(image,(job['width'],job['height']),method=Image.Resampling.LANCZOS))
  if len(images)>1:
   from diffusers.pipelines.ltx.pipeline_ltx_condition import LTXVideoCondition
   args['conditions']=[LTXVideoCondition(image=image,frame_index=0 if index==0 else job['frames']-1,strength=1.0) for index,image in enumerate(images)]
  else:args['image']=images[0]
  if job['referenceMode']=='image-to-image':args['strength']=max(job['strength'],1/job['steps'])
  else:
   if 'decode_timestep' in sig:args['decode_timestep']=.05
   if 'decode_noise_scale' in sig:args['decode_noise_scale']=.025
 if 'width' in sig:args['width']=job['width']
 if 'height' in sig:args['height']=job['height']
 if 'negative_prompt' in sig and job.get('negative'):args['negative_prompt']=job['negative']
 if 'guidance_scale' in sig:args['guidance_scale']=job['guidance']
 if job['kind']=='video':
  if 'num_frames' in sig:args['num_frames']=job['frames']
  if 'output_type' in sig:args['output_type']='np'
 def progress(pipeline,i,t,kwargs):
  emit(stage='generating',message=f'Creating your {job["kind"]}. Step {i+1} of {job["steps"]}.',progress=(i+1)/job['steps']);return kwargs
 if 'callback_on_step_end' in sig:args['callback_on_step_end']=progress
 elif 'callback' in sig:
  def legacy_progress(i,t,latents):emit(stage='generating',message=f'Creating your {job["kind"]}. Step {i+1} of {job["steps"]}.',progress=(i+1)/job['steps'])
  args['callback']=legacy_progress
 emit(stage='generating',message=f'Creating your {job["kind"]} locally. This can take time on smaller machines.',progress=0)
 with torch.inference_mode():result=pipe(**args)
 if job['kind']=='image':result.images[0].save(job['output'])
 else:export_to_video(result.frames[0],job['output'],fps=job['fps'])
 emit(stage='complete',message='Saved to your local library.',device=device)
if __name__=='__main__':
 try:main(json.loads(sys.stdin.read()))
 except Exception as e:
  emit(stage='error',message=str(e)[-1200:]);sys.exit(1)
