# Creative Studio validation

`npm run demo` opens an isolated PowerBrix Creative Demo profile. It does not update the installed app.

The packaged app includes 9 image and 7 video pipeline definitions, pinned to Hugging Face revisions. Runtime setup downloads a checksum-verified uv build and creates a private managed Python environment if one does not already exist, then installs PyTorch and Diffusers. Windows and macOS bootstrap checks run in the release workflow.

Validated on Apple Silicon: Tiny SD download, text-to-image and image-to-image; Zeroscope download and short video generation; authenticated image and video API requests and output downloads. LTX keyframe request routing and reference count validation are tested. Larger pipelines and Windows model generation have not been benchmarked or tested end to end. Installed models, generated files and reference images live in user data, not the installer.

The release includes separately generated showcase samples. Generation metadata identifies them as examples. They do not represent local-model quality benchmarks.
