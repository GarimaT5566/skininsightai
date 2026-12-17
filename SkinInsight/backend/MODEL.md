# Image model

SkinInsight uses the ResNet18 HAM10000 classifier and weights from
[miloszkrawczyk/skin-lesion-classifier](https://huggingface.co/miloszkrawczyk/skin-lesion-classifier).
The weight file is `app/models/resnet.pth` and is loaded as a tensor-only state
dictionary. The model card lists the weight and dataset license as CC BY-NC 4.0
(non-commercial use only).

The model estimates one of seven HAM10000 lesion categories. HAM10000 contains
dermatoscope images; ordinary phone-photo performance is unknown. This is an
educational project and must not be used for diagnosis or treatment decisions.

Dataset citation: Tschandl, P., Rosendahl, C., & Kittler, H. (2018). The HAM10000
dataset, a large collection of multi-source dermatoscopic images of common
pigmented skin lesions. *Scientific Data, 5*, 180161.
https://doi.org/10.1038/sdata.2018.161
