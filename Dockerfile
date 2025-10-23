FROM --platform=linux/amd64 ubuntu:20.04
ARG cpd
ARG BUILD_URL
ARG LOOPER_ID
ARG job_name
ARG job_url
ARG jenkins_url
ARG github_repo_git_url
ARG github_branch_name
ARG looper_job_type


ENV JOB_NAME=$job_name
ENV JOB_URL=$job_url
ENV JENKINS_URL=$jenkins_url
ENV LOOPER_RUN_ID=$LOOPER_ID
ENV GITHUB_REPO_GIT_URL=$github_repo_git_url
ENV GITHUB_BRANCH_NAME=$github_branch_name
ENV LOOPER_JOB_TYPE=$looper_job_type

# Create a working directory in the container
WORKDIR /app/

# # Copy package.json and package-lock.json into the container
COPY package*.json ./

# Update package repository information and install necessary packages
RUN apt-get update && \
  DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
  curl \
  tar \
  unixodbc \
  unixodbc-dev \
  ca-certificates \
  gcc \
  software-properties-common \
  openssh-client \
  sshpass \
  gnupg

RUN curl -sL https://deb.nodesource.com/setup_20.x  | bash -
RUN apt-get -y install nodejs
RUN npm install

# # Copy the rest of your project's source files into the container
COPY . .

# # Compile TypeScript code to JavaScript
RUN npm run build

## run tests
# RUN npm run test -- --concordid=${cpd} --buildurl=${BUILD_URL} --looperid=${LOOPER_ID}

# Make port 9090 available outside the container
EXPOSE 8080

# Create a new group with a specific id
RUN groupadd -g 10001 appGrp

# Create a new user with a specific id, no home directory, no shell, and add it to the new group
RUN useradd -u 10000 -s /usr/sbin/nologin -d /app/ -g appGrp app

# Set ownership of /app to the new user and group
RUN chown -R 10000:10001 /app

# Download and extract the shared library
RUN curl -O https://generic.ci.artifacts.walmart.com/artifactory/striudb-generic/thirdparty/connect64/ubuntu/450FC11/1.0.0/450FC11-1.0.0-ubuntu.tar.gz && \
  tar -zxvf 450FC11-1.0.0-ubuntu.tar.gz && \
  rm 450FC11-1.0.0-ubuntu.tar.gz

ENV LD_LIBRARY_PATH=/app/connect450FC11/lib/esql:$LD_LIBRARY_PATH

# # Set the user to the newly created user
USER app

ENV CLIENT_LOCALE=en_US.8859-1
ENV DB_LOCALE=en_US=.8859-1
ENV TranslationDLL=/app/connect450FC11/lib/cli/esql/igo4a304.so
ENV INFORMIXDIR=/app/connect450FC11

# CMD ["sleep", "200000"]
CMD ["npm", "run", "start"]